package com.ajnabi.config;

import com.corundumstudio.socketio.Configuration;
import com.corundumstudio.socketio.SocketConfig;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;

/**
 * Configures and creates the netty-socketio server configuration bean.
 * The actual server start/stop lifecycle is managed by SocketIOServerRunner.
 */
@org.springframework.context.annotation.Configuration
public class SocketIOConfig {

    @Value("${socketio.host:0.0.0.0}")
    private String host;

    @Value("${socketio.port:3001}")
    private int port;

    @Value("${socketio.allowed-origins:*}")
    private String allowedOrigins;

    @Value("${socketio.ping-timeout:60000}")
    private int pingTimeout;

    @Value("${socketio.ping-interval:25000}")
    private int pingInterval;

    @Bean
    public com.corundumstudio.socketio.SocketIOServer socketIOServer() {
        Configuration config = new Configuration();
        config.setHostname(host);
        config.setPort(port);

        // Allow configured frontend origin (netty-socketio expects a single origin or *)
        String socketOrigin = allowedOrigins != null && allowedOrigins.contains(",")
            ? allowedOrigins.split(",")[0].trim()
            : allowedOrigins;
        config.setOrigin(socketOrigin);

        // Heartbeat tuning for 1,000+ concurrent sockets without excessive ping traffic
        config.setPingTimeout(pingTimeout);
        config.setPingInterval(pingInterval);

        // Lean Netty thread pool + low-latency TCP options + payload cap (anti-DoS)
        config.setBossThreads(1);
        config.setWorkerThreads(4);
        config.setMaxFramePayloadLength(16384);
        config.setMaxHttpContentLength(16384);

        SocketConfig socketConfig = new SocketConfig();
        socketConfig.setReuseAddress(true);
        socketConfig.setTcpNoDelay(true);
        socketConfig.setTcpKeepAlive(true);
        config.setSocketConfig(socketConfig);

        // Use random session IDs (UUID-based)
        config.setRandomSession(true);

        return new com.corundumstudio.socketio.SocketIOServer(config);
    }
}
