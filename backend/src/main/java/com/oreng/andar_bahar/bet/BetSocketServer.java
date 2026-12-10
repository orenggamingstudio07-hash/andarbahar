package com.oreng.andar_bahar.bet;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.SmartLifecycle;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.corundumstudio.socketio.AckRequest;
import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;

@Component
public class BetSocketServer implements SmartLifecycle {

	private final BetPlacementService bets;

	private final int port;

	private final String origin;

	private SocketIOServer server;

	private boolean running;

	public BetSocketServer(
			BetPlacementService bets,
			@Value("${socket.port:9092}") int port,
			@Value("${app.cors.allowed-origins}") String origin) {
		this.bets = bets;
		this.port = port;
		this.origin = origin;
	}

	@Override
	public void start() {
		if (running) return;
		com.corundumstudio.socketio.Configuration config = new com.corundumstudio.socketio.Configuration();
		config.setHostname("0.0.0.0");
		config.setPort(port);
		config.setOrigin(origin);
		server = new SocketIOServer(config);
		server.addConnectListener(this::connect);
		server.addEventListener("bet:place", PlaceBetMessage.class, (client, data, ack) -> place(client, data, ack));
		server.addEventListener("bet:sync", RoundMessage.class, (client, data, ack) -> sync(client, data, ack));
		server.addEventListener("bet:clear", RoundMessage.class, (client, data, ack) -> clear(client, data, ack));
		server.start();
		running = true;
	}

	@Override
	public void stop() {
		if (server != null) server.stop();
		running = false;
	}

	@Override
	public boolean isRunning() {
		return running;
	}

	private void connect(SocketIOClient client) {
		String token = client.getHandshakeData().getSingleUrlParam("token");
		if (!bets.known(token)) {
			client.disconnect();
			return;
		}
		client.set("token", token);
	}

	private void place(SocketIOClient client, PlaceBetMessage data, AckRequest ack) {
		if (data == null) {
			reply(client, ack, () -> {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bet is missing");
			});
			return;
		}
		reply(client, ack, () -> bets.place(token(client), data.getTranId(), data.getRoundId(), data.getSpotId(), data.getAmount()).payload());
	}

	private void sync(SocketIOClient client, RoundMessage data, AckRequest ack) {
		reply(client, ack, () -> Map.of(
				"ok", true,
				"bets", bets.list(token(client), data.getRoundId()).stream().map(BetAck::payload).toList()));
	}

	private void clear(SocketIOClient client, RoundMessage data, AckRequest ack) {
		reply(client, ack, () -> {
			bets.clear(token(client), data.getRoundId());
			return Map.of("ok", true);
		});
	}

	private void reply(SocketIOClient client, AckRequest ack, Reply body) {
		if (ack == null || !ack.isAckRequested()) return;
		try {
			ack.sendAckData(body.get());
		} catch (ResponseStatusException ex) {
			int status = ex.getStatusCode().value();
			boolean retryable = status == HttpStatus.BAD_GATEWAY.value() || status == HttpStatus.SERVICE_UNAVAILABLE.value();
			boolean sessionClosed = status == HttpStatus.CONFLICT.value() || status == HttpStatus.UNAUTHORIZED.value();
			ack.sendAckData(BetAck.refused(retryable ? "retryable" : sessionClosed ? "session" : "refused", ex.getReason(), retryable, sessionClosed).payload());
		}
	}

	private static String token(SocketIOClient client) {
		Object token = client.get("token");
		return token == null ? "" : token.toString();
	}

	@FunctionalInterface
	private interface Reply {
		Object get();
	}

}
