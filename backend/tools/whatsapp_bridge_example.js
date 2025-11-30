/**
 * WhatsApp Bridge - Script Node.js
 * Este script ejecuta whatsapp-web.js y se comunica con el proceso Python
 * usando WebSocket o HTTP para pasar eventos y ejecutar comandos
 */

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');

class WhatsAppNodeBridge {
    constructor(pythonPort = 3001) {
        this.pythonPort = pythonPort;
        this.client = null;
        this.app = express();
        this.server = null;
        this.wss = null;
        this.pythonSocket = null;
    }

    async initialize() {
        try {
            console.log('🚀 Inicializando WhatsApp Bridge Node.js...');

            // Configurar Express
            this.app.use(cors());
            this.app.use(express.json());

            // Crear servidor HTTP
            this.server = http.createServer(this.app);
            this.wss = new WebSocket.Server({ server: this.server });

            // Configurar WebSocket
            this.wss.on('connection', (ws) => {
                console.log('🔌 Cliente Python conectado');
                this.pythonSocket = ws;

                ws.on('message', (data) => {
                    try {
                        const command = JSON.parse(data);
                        this.handlePythonCommand(command);
                    } catch (e) {
                        console.error('Error parseando comando:', e);
                    }
                });

                ws.on('close', () => {
                    console.log('❌ Cliente Python desconectado');
                    this.pythonSocket = null;
                });
            });

            // Configurar endpoints HTTP
            this.setupHttpEndpoints();

            // Iniciar servidor
            await this.startServer();

            // Inicializar cliente WhatsApp
            await this.initializeWhatsAppClient();

        } catch (error) {
            console.error('❌ Error inicializando bridge:', error);
            throw error;
        }
    }

    async startServer() {
        return new Promise((resolve) => {
            this.server.listen(3000, () => {
                console.log('✅ Servidor bridge escuchando en puerto 3000');
                resolve();
            });
        });
    }

    async initializeWhatsAppClient() {
        // Crear cliente con autenticación local
        this.client = new Client({
            authStrategy: new LocalAuth({
                clientId: 'cognita-whatsapp'
            }),
            puppeteer: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu'
                ]
            }
        });

        // Configurar eventos
        this.setupWhatsAppEvents();

        // Inicializar cliente
        await this.client.initialize();
        console.log('✅ Cliente WhatsApp inicializado');
    }

    setupWhatsAppEvents() {
        // Evento: Código QR para escanear
        this.client.on('qr', async (qr) => {
            console.log('📱 Código QR recibido');
            await this.sendToPython({
                type: 'qr_code',
                data: qr
            });
        });

        // Evento: Cliente listo
        this.client.on('ready', async () => {
            console.log('✅ Cliente WhatsApp listo');
            await this.sendToPython({
                type: 'client_ready',
                data: {}
            });
        });

        // Evento: Mensaje recibido
        this.client.on('message', async (msg) => {
            try {
                // Validar mensaje
                if (!this.isValidIncomingMessage(msg)) {
                    return;
                }

                // Formatear mensaje
                const messageData = this.formatMessage(msg);

                // Enviar a Python
                await this.sendToPython({
                    type: 'message_received',
                    data: messageData
                });

                console.log(`📨 Mensaje de ${messageData.contact.name}: ${messageData.body.substring(0, 50)}`);
            } catch (error) {
                console.error('Error procesando mensaje:', error);
            }
        });

        // Evento: Autenticación exitosa
        this.client.on('authenticated', () => {
            console.log('✅ Autenticado en WhatsApp Web');
        });

        // Evento: Desconectado
        this.client.on('disconnected', async (reason) => {
            console.log('❌ Cliente desconectado:', reason);
            await this.sendToPython({
                type: 'client_disconnected',
                data: { reason }
            });
        });

        // Evento: Cambio de estado del chat
        this.client.on('change_state', (state) => {
            console.log('Estado del cliente:', state);
        });
    }

    setupHttpEndpoints() {
        // Endpoint: Estado del cliente
        this.app.get('/status', (req, res) => {
            res.json({
                connected: this.client.info ? true : false,
                wid: this.client.info?.wid,
                wid_user: this.client.info?.wid?.user,
                session_exists: true
            });
        });

        // Endpoint: Enviar mensaje
        this.app.post('/send-message', async (req, res) => {
            try {
                const { to, message } = req.body;

                if (!to || !message) {
                    return res.status(400).json({
                        success: false,
                        error: 'Faltan parámetros: to, message'
                    });
                }

                // Formatear número
                const chatId = this.formatNumber(to);

                // Enviar mensaje
                const sentMessage = await this.client.sendMessage(chatId, message);

                res.json({
                    success: true,
                    message_id: sentMessage.id._serialized
                });

                console.log(`📤 Mensaje enviado a ${to}`);
            } catch (error) {
                console.error('Error enviando mensaje:', error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Endpoint: Responder a mensaje
        this.app.post('/reply-message', async (req, res) => {
            try {
                const { message_id, response } = req.body;

                if (!message_id || !response) {
                    return res.status(400).json({
                        success: false,
                        error: 'Faltan parámetros: message_id, response'
                    });
                }

                // Buscar mensaje
                const msg = await this.client.getMessageById(message_id);

                if (!msg) {
                    return res.status(404).json({
                        success: false,
                        error: 'Mensaje no encontrado'
                    });
                }

                // Responder
                const sentMessage = await msg.reply(response);

                res.json({
                    success: true,
                    message_id: sentMessage.id._serialized
                });

                console.log(`💬 Respuesta enviada a mensaje ${message_id}`);
            } catch (error) {
                console.error('Error respondiendo mensaje:', error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Endpoint: Obtener mensajes de chat
        this.app.get('/chat/:chatId', async (req, res) => {
            try {
                const { chatId } = req.params;
                const limit = parseInt(req.query.limit) || 50;

                // Obtener chat
                const chat = await this.client.getChatById(chatId);

                if (!chat) {
                    return res.status(404).json({
                        success: false,
                        error: 'Chat no encontrado'
                    });
                }

                // Obtener mensajes
                const messages = await chat.fetchMessages({ limit });

                res.json({
                    success: true,
                    chat: {
                        id: chat.id._serialized,
                        name: chat.name,
                        is_group: chat.isGroup,
                        unread_count: chat.unreadCount
                    },
                    messages: messages.map(msg => this.formatMessage(msg))
                });

                console.log(`🔄 Obtenidos ${messages.length} mensajes de ${chatId}`);
            } catch (error) {
                console.error('Error obteniendo chat:', error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Endpoint: Listar chats
        this.app.get('/chats', async (req, res) => {
            try {
                const chats = await this.client.getChats();

                const formattedChats = chats
                    .filter(chat => !chat.isGroup && chat.lastMessage)
                    .slice(0, 20)
                    .map(chat => ({
                        id: chat.id._serialized,
                        name: chat.name,
                        last_message: chat.lastMessage.body,
                        timestamp: chat.lastMessage.timestamp,
                        unread_count: chat.unreadCount
                    }));

                res.json({
                    success: true,
                    chats: formattedChats
                });

                console.log(`📋 Enviados ${formattedChats.length} chats`);
            } catch (error) {
                console.error('Error obteniendo chats:', error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });
    }

    async handlePythonCommand(command) {
        try {
            const { action } = command;

            switch (action) {
                case 'SEND_MESSAGE':
                    await this.handleSendMessage(command);
                    break;

                case 'REPLY_MESSAGE':
                    await this.handleReplyMessage(command);
                    break;

                case 'GET_CHAT_MESSAGES':
                    await this.handleGetChatMessages(command);
                    break;

                case 'GET_CHATS_LIST':
                    await this.handleGetChats(command);
                    break;

                default:
                    console.warn('Comando desconocido:', action);
            }
        } catch (error) {
            console.error('Error manejando comando Python:', error);
        }
    }

    async handleSendMessage(command) {
        const { to, message } = command;
        const chatId = this.formatNumber(to);

        try {
            const sentMessage = await this.client.sendMessage(chatId, message);

            await this.sendToPython({
                type: 'command_result',
                command_id: command.timestamp,
                success: true,
                data: {
                    message_id: sentMessage.id._serialized
                }
            });

            console.log(`📤 Mensaje enviado a ${to}`);
        } catch (error) {
            await this.sendToPython({
                type: 'command_result',
                command_id: command.timestamp,
                success: false,
                error: error.message
            });
        }
    }

    async handleReplyMessage(command) {
        const { message_id, response } = command;

        try {
            const msg = await this.client.getMessageById(message_id);

            if (!msg) {
                throw new Error('Mensaje no encontrado');
            }

            const sentMessage = await msg.reply(response);

            await this.sendToPython({
                type: 'command_result',
                command_id: command.timestamp,
                success: true,
                data: {
                    message_id: sentMessage.id._serialized
                }
            });

            console.log(`💬 Respuesta enviada a mensaje ${message_id}`);
        } catch (error) {
            await this.sendToPython({
                type: 'command_result',
                command_id: command.timestamp,
                success: false,
                error: error.message
            });
        }
    }

    formatMessage(msg) {
        const contact = msg._sender;

        return {
            id: msg.id._serialized,
            from: msg.from,
            to: msg.to,
            body: msg.body,
            timestamp: msg.timestamp,
            has_media: msg.hasMedia,
            type: msg.type,
            contact: {
                name: contact.name || 'Desconocido',
                pushname: contact.pushname || null,
                number: contact.id.user
            }
        };
    }

    isValidIncomingMessage(msg) {
        // Ignorar mensajes propios
        if (msg.fromMe) {
            return false;
        }

        // Ignorar mensajes de grupos
        if (msg.to && msg.to.groupMetadata) {
            return false;
        }

        // Ignorar mensajes vacíos
        if (!msg.body || !msg.body.trim()) {
            return false;
        }

        return true;
    }

    formatNumber(number) {
        // Remover caracteres no numéricos
        let formatted = number.replace(/\D/g, '');

        // Agregar @c.us si no lo tiene
        if (!formatted.endsWith('@c.us') && !formatted.endsWith('@g.us')) {
            formatted += '@c.us';
        }

        return formatted;
    }

    async sendToPython(data) {
        if (this.pythonSocket && this.pythonSocket.readyState === WebSocket.OPEN) {
            this.pythonSocket.send(JSON.stringify(data));
        }
    }

    async shutdown() {
        try {
            console.log('🔄 Cerrando WhatsApp Bridge...');

            if (this.client) {
                await this.client.destroy();
            }

            if (this.server) {
                this.server.close();
            }

            if (this.wss) {
                this.wss.close();
            }

            console.log('✅ Bridge cerrado correctamente');
        } catch (error) {
            console.error('Error cerrando bridge:', error);
        }
    }
}

// Ejecutar bridge
if (require.main === module) {
    const bridge = new WhatsAppNodeBridge();

    bridge.initialize()
        .then(() => {
            console.log('🎉 WhatsApp Bridge iniciado correctamente');
            console.log('📡 Esperando eventos...');
        })
        .catch((error) => {
            console.error('❌ Error fatal:', error);
            process.exit(1);
        });

    // Manejar cierre
    process.on('SIGINT', async () => {
        await bridge.shutdown();
        process.exit(0);
    });

    process.on('SIGTERM', async () => {
        await bridge.shutdown();
        process.exit(0);
    });
}

module.exports = WhatsAppNodeBridge;
