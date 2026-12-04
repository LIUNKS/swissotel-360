package com.swissotel.swissotel360.guests.domain.model.commands;

/** Self-service guest profile registration; userId always comes from the authenticated caller. */
public record RegisterOwnGuestProfileCommand(Long userId, String documentTypeCode, String documentNumber,
		String firstName, String lastName, String email, String phone, String countryOfOrigin) {
}
