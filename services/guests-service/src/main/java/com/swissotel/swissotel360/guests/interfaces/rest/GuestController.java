package com.swissotel.swissotel360.guests.interfaces.rest;

import com.swissotel.swissotel360.guests.application.commandservices.GuestCommandService;
import com.swissotel.swissotel360.guests.application.queryservices.GuestQueryService;
import com.swissotel.swissotel360.guests.domain.model.queries.FindGuestByDocumentQuery;
import com.swissotel.swissotel360.guests.domain.model.queries.GetGuestByPublicIdQuery;
import com.swissotel.swissotel360.guests.domain.model.queries.SearchGuestsQuery;
import com.swissotel.swissotel360.guests.interfaces.rest.resources.CreateGuestResource;
import com.swissotel.swissotel360.guests.interfaces.rest.resources.GuestResource;
import com.swissotel.swissotel360.guests.interfaces.rest.resources.UpdateGuestResource;
import com.swissotel.swissotel360.guests.interfaces.rest.resources.LinkGuestAccountResource;
import com.swissotel.swissotel360.guests.domain.model.commands.LinkGuestAccountCommand;
import com.swissotel.swissotel360.guests.interfaces.rest.transform.GuestCommandAssembler;
import com.swissotel.swissotel360.guests.interfaces.rest.transform.CreateGuestCommandAssembler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.swissotel.swissotel360.guests.domain.exceptions.GuestNotFoundException;
import com.swissotel.swissotel360.guests.domain.model.commands.RegisterOwnGuestProfileCommand;
import com.swissotel.swissotel360.shared.infrastructure.security.AuthenticatedUserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/guests")
@Tag(name = "Guests", description = "Guest identity and profile management")
public class GuestController {
	private final GuestCommandService commandService;
	private final GuestQueryService queryService;

	public GuestController(GuestCommandService commandService, GuestQueryService queryService) {
		this.commandService = commandService;
		this.queryService = queryService;
	}

	@GetMapping
	@PreAuthorize("hasAuthority('guests.view')")
	@Operation(summary = "Search guests", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({ @ApiResponse(responseCode = "200", description = "Paged guest results"),
			@ApiResponse(responseCode = "403", description = "Permission denied") })
	public ResponseEntity<?> search(@RequestParam(required = false) String q,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		var query = new SearchGuestsQuery(q, page, size);
		var result = queryService.search(query.query(), query.page(), query.size());
		var content = result.content().stream().map(GuestResource::from).toList();
		return ResponseEntity.ok(new PageImpl<>(content, PageRequest.of(page, size), result.totalElements()));
	}

	@GetMapping("/lookup")
	@PreAuthorize("hasAuthority('guests.view')")
	@Operation(summary = "Find guest by identity document", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Guest found", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "404", description = "Guest not found"),
			@ApiResponse(responseCode = "403", description = "Permission denied") })
	public ResponseEntity<GuestResource> lookup(@RequestParam String documentTypeCode,
			@RequestParam String documentNumber) {
		var query = new FindGuestByDocumentQuery(documentTypeCode, documentNumber);
		return ResponseEntity
				.ok(GuestResource.from(queryService.findByDocument(query.documentTypeCode(), query.documentNumber())));
	}

	@GetMapping("/me")
	@PreAuthorize("isAuthenticated()")
	@Operation(summary = "Get the caller's own guest profile", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Guest found", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "404", description = "Caller has no guest profile"),
			@ApiResponse(responseCode = "401", description = "Authentication required") })
	public ResponseEntity<GuestResource> getMe(@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return ResponseEntity.ok(GuestResource.from(queryService.findByUserId(principal.userId())
				.orElseThrow(() -> new GuestNotFoundException("me"))));
	}

	@PostMapping("/me")
	@PreAuthorize("isAuthenticated()")
	@Operation(summary = "Create and link the caller's own guest profile", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Guest created and linked", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "400", description = "Invalid input"),
			@ApiResponse(responseCode = "404", description = "Document type not found"),
			@ApiResponse(responseCode = "409", description = "Caller already has a profile, or document already registered"),
			@ApiResponse(responseCode = "401", description = "Authentication required") })
	public ResponseEntity<GuestResource> registerMe(@AuthenticationPrincipal AuthenticatedUserPrincipal principal,
			@Valid @RequestBody CreateGuestResource r) {
		var command = new RegisterOwnGuestProfileCommand(principal.userId(), r.documentTypeCode(),
				r.documentNumber(), r.firstName(), r.lastName(), r.email(), r.phone(), r.countryOfOrigin());
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(GuestResource.from(commandService.registerOwnProfile(command)));
	}

	@GetMapping("/{publicId}")
	@PreAuthorize("hasAuthority('guests.view')")
	@Operation(summary = "Get guest by public identifier", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Guest found", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "404", description = "Guest not found"),
			@ApiResponse(responseCode = "403", description = "Permission denied") })
	public ResponseEntity<GuestResource> getOne(@PathVariable UUID publicId) {
		return ResponseEntity
				.ok(GuestResource.from(queryService.getByPublicId(new GetGuestByPublicIdQuery(publicId).publicId())));
	}

	@PostMapping
	@PreAuthorize("hasAuthority('guests.manage')")
	@Operation(summary = "Create guest", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Guest created", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "400", description = "Invalid input"),
			@ApiResponse(responseCode = "404", description = "Document type not found"),
			@ApiResponse(responseCode = "409", description = "Duplicate document"),
			@ApiResponse(responseCode = "403", description = "Permission denied") })
	public ResponseEntity<GuestResource> create(@Valid @RequestBody CreateGuestResource resource) {
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(GuestResource.from(commandService.create(CreateGuestCommandAssembler.toCommand(resource))));
	}

	@PutMapping("/{publicId}")
	@PreAuthorize("hasAuthority('guests.manage')")
	@Operation(summary = "Update guest profile", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Guest updated", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "400", description = "Invalid input"),
			@ApiResponse(responseCode = "404", description = "Guest not found"),
			@ApiResponse(responseCode = "403", description = "Permission denied") })
	public ResponseEntity<GuestResource> update(@PathVariable UUID publicId,
			@Valid @RequestBody UpdateGuestResource resource) {
		return ResponseEntity
				.ok(GuestResource.from(commandService.update(GuestCommandAssembler.toCommand(publicId, resource))));
	}

	@PostMapping("/{guestPublicId}/link-account")
	@PreAuthorize("hasAuthority('guests.manage')")
	@Operation(summary = "Link an IAM account to a guest", security = @SecurityRequirement(name = "bearerAuth"))
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "IAM account linked", content = @Content(schema = @Schema(implementation = GuestResource.class))),
			@ApiResponse(responseCode = "404", description = "Guest or IAM user not found"),
			@ApiResponse(responseCode = "409", description = "IAM account already linked to a guest"),
			@ApiResponse(responseCode = "403", description = "Permission denied")
	})
	public ResponseEntity<GuestResource> linkAccount(@PathVariable UUID guestPublicId,
			@Valid @RequestBody LinkGuestAccountResource resource) {
		var command = new LinkGuestAccountCommand(guestPublicId, resource.userPublicId());
		return ResponseEntity.ok(GuestResource.from(commandService.linkUserAccount(command)));
	}
}
