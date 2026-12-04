package com.swissotel.swissotel360.guests.application.internal.commandservices;

import com.swissotel.swissotel360.guests.application.commandservices.GuestCommandService;
import com.swissotel.swissotel360.guests.domain.exceptions.DocumentTypeNotFoundException;
import com.swissotel.swissotel360.guests.domain.exceptions.DuplicateGuestException;
import com.swissotel.swissotel360.guests.domain.exceptions.GuestNotFoundException;
import com.swissotel.swissotel360.guests.domain.exceptions.UserAlreadyLinkedException;
import com.swissotel.swissotel360.guests.domain.exceptions.UserNotFoundException;
import com.swissotel.swissotel360.guests.domain.model.commands.LinkGuestAccountCommand;
import com.swissotel.swissotel360.guests.domain.model.valueobjects.IdentityDocumentNumber;
import com.swissotel.swissotel360.guests.application.internal.outboundservices.acl.IamGuestAccountOutboundService;
import com.swissotel.swissotel360.guests.domain.model.aggregates.Guest;
import com.swissotel.swissotel360.guests.domain.model.commands.CreateGuestCommand;
import com.swissotel.swissotel360.guests.domain.model.commands.RegisterOwnGuestProfileCommand;
import com.swissotel.swissotel360.guests.domain.model.commands.UpdateGuestCommand;
import com.swissotel.swissotel360.guests.domain.repositories.DocumentTypeRepository;
import com.swissotel.swissotel360.guests.domain.repositories.GuestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GuestCommandServiceImpl implements GuestCommandService {
	private final GuestRepository guestRepository;
	private final DocumentTypeRepository documentTypeRepository;
	private final IamGuestAccountOutboundService iamGuestAccountOutboundService;

	public GuestCommandServiceImpl(GuestRepository guestRepository, DocumentTypeRepository documentTypeRepository,
			IamGuestAccountOutboundService iamGuestAccountOutboundService) {
		this.guestRepository = guestRepository;
		this.documentTypeRepository = documentTypeRepository;
		this.iamGuestAccountOutboundService = iamGuestAccountOutboundService;
	}

	@Override
	@Transactional
	public Guest create(CreateGuestCommand command) {
		return createGuest(null, command.documentTypeCode(), command.documentNumber(), command.firstName(),
				command.lastName(), command.email(), command.phone(), command.countryOfOrigin());
	}

	@Override
	@Transactional
	public Guest registerOwnProfile(RegisterOwnGuestProfileCommand command) {
		if (command.userId() == null) {
			throw new IllegalArgumentException("IAM user identifier is required");
		}
		if (guestRepository.existsByUserId(command.userId())) {
			throw new UserAlreadyLinkedException();
		}
		// Never claims an existing profile (staff-created): a duplicate document is rejected.
		return createGuest(command.userId(), command.documentTypeCode(), command.documentNumber(),
				command.firstName(), command.lastName(), command.email(), command.phone(),
				command.countryOfOrigin());
	}

	private Guest createGuest(Long userId, String documentTypeCode, String documentNumber, String firstName,
			String lastName, String email, String phone, String countryOfOrigin) {
		var code = documentTypeCode == null ? "" : documentTypeCode.trim();
		var documentType = documentTypeRepository.findByCode(code)
				.orElseThrow(() -> new DocumentTypeNotFoundException(code));
		var identityDocument = new IdentityDocumentNumber(documentType.code(), documentNumber);
		var number = identityDocument.value();
		if (guestRepository.existsByDocument(documentType.id(), number)) {
			throw new DuplicateGuestException(documentType.code(), number);
		}
		var guest = new Guest(null, null, userId, documentType.id(), documentType.code(), number,
				firstName, lastName, email, phone, countryOfOrigin, null);
		return guestRepository.save(guest);
	}

	@Override
	@Transactional
	public Guest update(UpdateGuestCommand command) {
		var guest = guestRepository.findByPublicId(command.publicId())
				.orElseThrow(() -> new GuestNotFoundException(command.publicId().toString()));
		guest.updateProfile(command.firstName(), command.lastName(), command.email(), command.phone(),
				command.countryOfOrigin());
		return guestRepository.save(guest);
	}

	@Override
	@Transactional
	public Guest linkUserAccount(LinkGuestAccountCommand command) {
		var guest = guestRepository.findByPublicId(command.guestPublicId())
				.orElseThrow(() -> new GuestNotFoundException(command.guestPublicId().toString()));
		var userId = iamGuestAccountOutboundService.fetchInternalUserId(command.userPublicId())
				.orElseThrow(() -> new UserNotFoundException(command.userPublicId()));
		if (guest.getUserId() != null || guestRepository.existsByUserId(userId)) {
			throw new UserAlreadyLinkedException();
		}
		guest.linkUserAccount(userId);
		return guestRepository.save(guest);
	}
}
