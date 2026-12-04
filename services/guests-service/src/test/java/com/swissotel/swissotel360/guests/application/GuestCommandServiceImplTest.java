package com.swissotel.swissotel360.guests.application;

import com.swissotel.swissotel360.guests.application.internal.commandservices.GuestCommandServiceImpl;
import com.swissotel.swissotel360.guests.domain.exceptions.DuplicateGuestException;
import com.swissotel.swissotel360.guests.domain.exceptions.UserAlreadyLinkedException;
import com.swissotel.swissotel360.guests.domain.model.aggregates.Guest;
import com.swissotel.swissotel360.guests.domain.model.commands.RegisterOwnGuestProfileCommand;
import com.swissotel.swissotel360.guests.domain.model.valueobjects.DocumentType;
import com.swissotel.swissotel360.guests.domain.repositories.DocumentTypeRepository;
import com.swissotel.swissotel360.guests.domain.repositories.GuestRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class GuestCommandServiceImplTest {
	private GuestRepository guests;
	private GuestCommandServiceImpl service;

	@BeforeEach
	void setUp() {
		guests = mock(GuestRepository.class);
		var types = mock(DocumentTypeRepository.class);
		when(types.findByCode("DNI")).thenReturn(Optional.of(new DocumentType(1L, "DNI", "DNI", true)));
		service = new GuestCommandServiceImpl(guests, types, null);
	}

	private static RegisterOwnGuestProfileCommand command() {
		return new RegisterOwnGuestProfileCommand(7L, "DNI", "12345678", "Ana", "Garcia", null, null, null);
	}

	@Test
	void registersOwnProfileLinkedToCaller() {
		when(guests.save(any(Guest.class))).thenAnswer(i -> i.getArgument(0));
		var guest = service.registerOwnProfile(command());
		assertEquals(7L, guest.getUserId());
		assertEquals("12345678", guest.getDocumentNumber());
	}

	@Test
	void rejectsWhenCallerAlreadyLinked() {
		when(guests.existsByUserId(7L)).thenReturn(true);
		assertThrows(UserAlreadyLinkedException.class, () -> service.registerOwnProfile(command()));
		verify(guests, never()).save(any());
	}

	@Test
	void rejectsDuplicateDocumentWithoutClaiming() {
		when(guests.existsByDocument(1L, "12345678")).thenReturn(true);
		assertThrows(DuplicateGuestException.class, () -> service.registerOwnProfile(command()));
		verify(guests, never()).save(any());
	}
}
