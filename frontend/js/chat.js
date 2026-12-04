window.PCZ_CHAT = (() => {
  let socket = null;
  let roomCode = null;

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // Ignore audio block before interaction
    }
  }

  function connect(handlers) {
    if (typeof window.io !== 'function') return null;
    if (socket) return socket;
    socket = window.io({ withCredentials: true });

    socket.on('connect', () => {
      handlers.onConnect && handlers.onConnect();
    });
    socket.on('chat:joined', (payload) => {
      roomCode = payload.room.room_code;
      handlers.onJoined && handlers.onJoined(payload);
    });
    socket.on('chat:message', (msg) => {
      if (msg.sender_type !== 'customer') playChime();
      handlers.onMessage && handlers.onMessage(msg);
    });
    socket.on('chat:messages_read', (data) => {
      handlers.onRead && handlers.onRead(data);
    });
    socket.on('staff:presence', (data) => {
      handlers.onPresence && handlers.onPresence(data);
    });
    socket.on('chat:typing', (data) => {
      handlers.onTyping && handlers.onTyping(data);
    });
    socket.on('chat:error', (err) => {
      handlers.onError && handlers.onError(err);
    });
    return socket;
  }

  function restoreCustomerChat(token) {
    if (!socket) return;
    socket.emit('chat:restore', { token });
  }

  function joinRoom(customerName, customerPhone, customerToken = null) {
    if (!socket) return;
    socket.emit('chat:join', { customerName, customerPhone, roomCode, customerToken });
  }

  function sendMessage(messageText, attachmentPath = null) {
    if (!socket || !roomCode) return;
    socket.emit('chat:message', {
      roomCode,
      messageText,
      attachmentPath,
      senderType: 'customer',
    });
  }

  function sendTyping(isTyping) {
    if (!socket || !roomCode) return;
    socket.emit('chat:typing', { roomCode, senderType: 'customer', isTyping });
  }

  function resetRoom() {
    roomCode = null;
  }

  function getRoomCode() {
    return roomCode;
  }

  return { connect, restoreCustomerChat, joinRoom, sendMessage, sendTyping, resetRoom, getRoomCode };
})();
