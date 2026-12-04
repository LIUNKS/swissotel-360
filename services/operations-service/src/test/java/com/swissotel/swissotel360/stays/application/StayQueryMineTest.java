package com.swissotel.swissotel360.stays.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.swissotel.swissotel360.stays.application.internal.outboundservices.acl.StayCollaboratorsOutboundService;
import com.swissotel.swissotel360.stays.application.internal.outboundservices.acl.StayGuestSnapshot;
import com.swissotel.swissotel360.stays.application.internal.outboundservices.acl.StayRoomSnapshot;
import com.swissotel.swissotel360.stays.application.internal.queryservices.StayQueryServiceImpl;
import com.swissotel.swissotel360.stays.domain.aggregates.Stay;
import com.swissotel.swissotel360.stays.domain.repositories.StayRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class StayQueryMineTest {
	private final StayRepository stays = mock(StayRepository.class);
	private final StayCollaboratorsOutboundService collaborators = mock(StayCollaboratorsOutboundService.class);
	private final StayQueryServiceImpl service = new StayQueryServiceImpl(stays, collaborators);

	@Test
	void returnsActiveStaysOfCallerGuest() {
		var guest = new StayGuestSnapshot(20L, UUID.randomUUID(), 7L, "Ada", "a@x.com", "DNI", "1");
		var stay = Stay.checkIn(100L, 30L, 20L, 1L, Instant.parse("2026-11-22T15:00:00Z"), "SW26-X", java.math.BigDecimal.TEN);
		when(collaborators.currentUserId()).thenReturn(7L);
		when(collaborators.findGuestByUserId(7L)).thenReturn(Optional.of(guest));
		when(stays.findActiveByGuestId(20L)).thenReturn(List.of(stay));
		when(collaborators.findRoom(30L))
				.thenReturn(Optional.of(new StayRoomSnapshot(30L, UUID.randomUUID(), 2L, "301", "OCCUPIED")));

		var result = service.listMine();

		assertEquals(1, result.size());
		assertEquals("301", result.get(0).roomNumber());
	}

	@Test
	void returnsEmptyWhenCallerHasNoGuestProfile() {
		when(collaborators.currentUserId()).thenReturn(8L);
		when(collaborators.findGuestByUserId(8L)).thenReturn(Optional.empty());

		assertTrue(service.listMine().isEmpty());
		verify(stays, never()).findActiveByGuestId(org.mockito.ArgumentMatchers.any());
	}
}
