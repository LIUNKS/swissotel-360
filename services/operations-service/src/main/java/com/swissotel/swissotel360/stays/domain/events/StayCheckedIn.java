package com.swissotel.swissotel360.stays.domain.events;

import com.swissotel.swissotel360.stays.domain.model.StayId;
import java.math.BigDecimal;

public record StayCheckedIn(StayId id, Long reservationId, Long guestId, Long roomId, String reservationCode,
		BigDecimal roomChargeAmount) {
}
