package com.swissotel.swissotel360.billing.application.command;

import java.math.BigDecimal;

/** reservationCode and roomChargeAmount are nullable (events published before room charges existed). */
public record RegisterFolioCommand(Long stayId, String reservationCode, BigDecimal roomChargeAmount) {
}
