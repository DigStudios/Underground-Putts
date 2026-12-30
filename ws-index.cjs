'use strict';

const WebSocket = require('./ws-websocket.cjs');

WebSocket.createWebSocketStream = require('./ws-stream.cjs');
WebSocket.Server = require('./ws-websocket-server.cjs');
WebSocket.Receiver = require('./ws-receiver.cjs');
WebSocket.Sender = require('./ws-sender.cjs');

WebSocket.WebSocket = WebSocket;
WebSocket.WebSocketServer = WebSocket.Server;

module.exports = WebSocket;
