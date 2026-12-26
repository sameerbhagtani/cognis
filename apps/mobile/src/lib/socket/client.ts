import { io, type Socket } from "socket.io-client";

import { getSessionCookie } from "@/lib/auth";

type RoomAck = { ok: boolean; error?: string };

type Room = { kind: "workspace" | "chat"; id: string };

const ROOM_REQUEST_TIMEOUT_MS = 10_000;
const REFUSED_RETRY_MS = 15_000;

let socket: Socket | null = null;
let connecting: Promise<Socket> | null = null;

/**
 * The rooms this app wants to be in, which outlives any one connection. The
 * server forgets a socket's rooms when it drops and knows a reconnected one only
 * as a stranger, so this is what gets replayed to it.
 */
const rooms = new Map<string, Room>();

/** Told once a dropped connection is back and its rooms are rejoined. */
const reconnectListeners = new Set<() => void>();

/**
 * Asks to enter or leave a room. Never rejects: a request lost to a dropped
 * connection needs no handling here, because reconnecting replays `rooms`.
 */
async function requestRoom(target: Socket, action: "join" | "leave", { kind, id }: Room) {
    const event = `${kind}:${action}`;

    try {
        const ack: RoomAck = await target.timeout(ROOM_REQUEST_TIMEOUT_MS).emitWithAck(event, id);

        if (!ack.ok) console.warn(`${event} was refused: ${ack.error}`);
    } catch {
        console.warn(`${event} got no answer`);
    }
}

/**
 * Keeps one socket subscribed across drops. Socket.IO reconnects the transport
 * by itself, but nothing else: the rooms are gone, and so is every event sent
 * while it was down.
 */
function keepSubscribed(created: Socket) {
    let missedEvents = false;

    created.on("disconnect", () => {
        missedEvents = true;
    });

    created.on("connect_error", (error) => {
        missedEvents = true;

        // Still active means the network failed and Socket.IO is retrying. Not
        // active means the server refused the handshake, after which it never
        // tries again. An expired session won't fix itself, but "too many open
        // connections" does: a phone that drops abruptly leaves its old socket
        // counted until the server notices, up to 45 seconds later.
        if (created.active || error.message === "Unauthorized") return;

        setTimeout(() => {
            if (socket === created) created.connect();
        }, REFUSED_RETRY_MS);
    });

    created.on("connect", () => {
        const shouldCatchUp = missedEvents;
        missedEvents = false;

        // Rejoined before anyone refetches. The other way round leaves a gap
        // between the two where a change reaches neither.
        void Promise.all(
            [...rooms.values()].map((room) => requestRoom(created, "join", room)),
        ).then(() => {
            if (!shouldCatchUp || !created.connected) return;

            for (const listener of reconnectListeners) listener();
        });
    });
}

/**
 * `extraHeaders` only reaches the wire on React Native — engine.io-client
 * detects the environment and passes it straight into RN's WebSocket
 * `headers` option, something a browser's WebSocket API has no equivalent
 * for. A browser doesn't need one: it sends the cookie on the handshake
 * itself. RN is also why `transports` is pinned to websocket: it doesn't get
 * the header through on the XHR-polling path the way a browser would.
 *
 * The cookie is read once, at connect time. A reconnect after a drop reuses
 * this same options object rather than re-reading it, so a session that
 * rotates mid-connection would need a fresh socket, not just a reconnect —
 * fine for how long Better Auth sessions live, worth revisiting if that ever
 * changes.
 */
async function createSocket(): Promise<Socket> {
    const cookie = await getSessionCookie();

    const created = io(process.env.EXPO_PUBLIC_SERVER_URL, {
        transports: ["websocket"],
        extraHeaders: cookie ? { cookie } : undefined,
    });

    keepSubscribed(created);

    return created;
}

/** Lazily creates and memoizes the one socket connection for the app's lifetime. */
export function getSocket(): Promise<Socket> {
    if (socket) return Promise.resolve(socket);

    connecting ??= createSocket().then((created) => {
        socket = created;
        return created;
    });

    return connecting;
}

/**
 * Recorded before anything is sent, so a room asked for while offline is joined
 * by the connect handler. Only sent here when already connected, since Socket.IO
 * would otherwise buffer it and join the same room twice.
 */
async function joinRoom(room: Room) {
    rooms.set(`${room.kind}:${room.id}`, room);

    const activeSocket = await getSocket();

    if (activeSocket.connected) await requestRoom(activeSocket, "join", room);
}

/** Nothing to send while offline: the server dropped the room with the socket. */
async function leaveRoom(room: Room) {
    rooms.delete(`${room.kind}:${room.id}`);

    const activeSocket = await getSocket();

    if (activeSocket.connected) await requestRoom(activeSocket, "leave", room);
}

export function joinWorkspace(workspaceId: string) {
    return joinRoom({ kind: "workspace", id: workspaceId });
}

export function leaveWorkspace(workspaceId: string) {
    return leaveRoom({ kind: "workspace", id: workspaceId });
}

export function joinChat(chatId: string) {
    return joinRoom({ kind: "chat", id: chatId });
}

export function leaveChat(chatId: string) {
    return leaveRoom({ kind: "chat", id: chatId });
}

/**
 * Calls back whenever a dropped connection returns, which is the moment to
 * refetch: whatever changed in between was never delivered. Not called for the
 * first connection. Returns the unsubscribe.
 */
export function onReconnect(listener: () => void) {
    reconnectListeners.add(listener);

    return () => {
        reconnectListeners.delete(listener);
    };
}

/** Call on sign-out so a stale session's socket doesn't linger into the next one. */
export function disconnectSocket() {
    socket?.disconnect();
    socket = null;
    connecting = null;
    rooms.clear();
}
