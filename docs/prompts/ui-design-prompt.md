# Prompt — Agente de diseño UI · Swissotel 360

Eres un diseñador de interfaces. Diseña la UI completa (pantallas, layouts, componentes, estados) de **Swissotel 360**, un sistema de gestión hotelera para un hotel 5 estrellas. **No generes código**: entrega diseños/mockups. No necesitas saber nada del backend; abajo está todo lo que el sistema permite hacer.

## Identidad visual
- Hotel de lujo, sobrio y elegante. Interfaz en **español**.
- Dos experiencias distintas con el mismo sistema visual:
  1. **Portal del huésped** (cliente): cálido, aspiracional, pocas acciones, mobile-first.
  2. **Panel de staff** (back-office): denso, eficiente, tablas y filtros, desktop-first.
- Moneda: soles (S/). Fechas formato dd/mm/aaaa.
- Diseña siempre estados: cargando, vacío, error, sin permiso, éxito (toast/confirmación).

## Roles (cada uno ve un menú distinto)
| Rol | Qué hace |
|---|---|
| **Huésped** | Se registra solo, busca disponibilidad, cotiza, reserva, ve/cancela sus reservas, pide servicios a la habitación durante su estadía. |
| **Recepcionista** | Huéspedes, reservas, check-in/check-out, llaves digitales, solicitudes de servicio, cobros, pagos y comprobantes. Cambia estado de habitaciones (excepto fuera de servicio). |
| **Housekeeping** | Ve habitaciones, cambia estado (p. ej. limpieza → disponible), atiende solicitudes de servicio. |
| **Gerente** | Todo lo anterior + gestiona tipos de habitación, habitaciones, tarifas y crea cuentas de staff. |
| **Super Admin** | Todo. |

Botones/menús que el rol no puede usar **no deben mostrarse**.

---

## 1. Autenticación
- **Iniciar sesión**: email, contraseña. Error "credenciales inválidas".
- **Registrarse** (solo huéspedes): nombre completo (máx 120), email (máx 150), contraseña (6–120 caracteres).
- **Cerrar sesión** (en menú de usuario).
- **Mi perfil** (lectura): nombre, email, rol.
- No existe recuperar contraseña ni editar perfil → no diseñar.

## 2. Gestión de staff (Gerente / Admin)
- **Crear usuario de staff**: nombre completo, email, contraseña, rol (Gerente, Recepcionista, Housekeeping, Super Admin, Huésped). Error si el email ya existe.
- **Ver detalle de usuario**: nombre, email, rol.
- No hay listado, edición ni eliminación de usuarios → solo formulario de alta + confirmación.

## 3. Huéspedes (Recepción / Gerente)
- **Listado con buscador** de texto libre, paginado. Columnas: nombre, apellido, tipo y nº documento, email, teléfono, país, fecha de registro.
- **Buscar por documento**: tipo de documento + número (acceso rápido en recepción).
- **Crear huésped**: tipo de documento (DNI / Pasaporte / Carné de Extranjería), número de documento, nombres, apellidos, email (opcional), teléfono (opcional), país de origen (opcional).
  - Validación visible: DNI = exactamente 8 dígitos; Pasaporte/CE = alfanumérico hasta 20.
- **Editar huésped**: mismos campos **excepto documento** (inmutable, mostrar bloqueado).
- **Ficha del huésped**: datos + botón "Vincular cuenta de usuario" (asocia una cuenta del portal al huésped).

## 4. Habitaciones y tarifas
### Tipos de habitación (Gerente)
- Lista/tarjetas: nombre, capacidad (personas), descripción, **precio actual**.
- Crear/editar: nombre (máx 60), capacidad, descripción. Eliminar con confirmación.
- **Tarifas por tipo**: tabla con precio, temporada (ej. "temporada alta"), vigente desde, vigente hasta.
  - Crear tarifa: precio, temporada (opcional), desde, hasta (opcional = indefinida).
  - Cerrar tarifa: indicar fecha fin. Eliminar tarifa.

### Habitaciones físicas
- **Tablero de habitaciones** (vista mapa/grilla por piso + vista tabla), filtros por tipo y estado, paginado. Cada habitación: número, piso, tipo, estado.
- Estados con color: **Disponible**, **Ocupada**, **En limpieza**, **Fuera de servicio**.
- Crear habitación (Gerente): tipo, número (máx 10), piso. Editar: tipo y piso (número no editable; no se puede cambiar tipo si está ocupada).
- **Cambiar estado** (acción rápida en la tarjeta), solo transiciones válidas:
  - Disponible → Fuera de servicio (solo Gerente)
  - En limpieza → Disponible (Housekeeping / Gerente) o → Fuera de servicio (Gerente)
  - Fuera de servicio → Disponible (Gerente)
  - Ocupada → En limpieza: **no manual**, ocurre al hacer check-out.

## 5. Disponibilidad y cotización (todos, incluido huésped)
- **Buscador**: fecha de llegada, fecha de salida, nº de huéspedes (opcional).
- Resultados por tipo de habitación: nombre, capacidad, habitaciones disponibles, precio por noche, total de la estadía. CTA "Reservar".
- **Cotización detallada** de un tipo: nº de noches, total y **desglose por noche** (fecha + precio).

## 6. Reservas
- **Crear reserva**: huésped (staff lo elige; el huésped no), tipo de habitación, llegada (hoy o futuro), salida, **modalidad de pago**:
  - *Pago inmediato* → queda **Pendiente** con un plazo de 15 min para pagar (mostrar cuenta regresiva); si vence se cancela sola.
  - *Pago diferido* (pagar en el hotel) → queda **Confirmada** directo.
- **Resultado/detalle de reserva**: código de reserva (ej. SW26-7H3KQ9XA, destacado y copiable), estado, huésped, tipo de habitación, fechas, noches, modalidad de pago, total, desglose por noche, vence el plazo a las…, fecha de creación, aviso de prepago.
- **Listado de reservas** (staff), paginado, filtros: estado, huésped, código, rango de fecha de llegada. Columnas: código, huésped, tipo, llegada, salida, modalidad, total, estado, creada.
- **Buscar por código** (acceso rápido).
- **Mis reservas** (huésped): tarjetas con lo mismo.
- **Modificar** (tipo y fechas): solo si está Pendiente, o Confirmada con pago diferido.
- **Confirmar pago** (Recepción): Pendiente → Confirmada.
- **Cancelar**: nota opcional (máx 200), con diálogo de confirmación.
- Estados: **Pendiente**, **Confirmada**, **Cancelada** (motivo: solicitud del huésped / staff / tiempo de pago agotado), **Completada**. Mostrar línea de tiempo del estado.

## 7. Operaciones (Recepción)
### Check-in
- Formulario: código de reserva, tipo y nº de documento del huésped, habitación (opcional; si no se elige, el sistema asigna una disponible del tipo reservado).
- Pantalla de éxito: nº de habitación, **código de acceso de la llave digital** (grande, mostrarlo una sola vez), estado, hora de ingreso.

### Estadías
- Lista filtrable por estado (**Activa** / **Cerrada**): habitación, estado, ingreso, salida.
- Detalle de estadía con accesos a: folio (cuenta), llaves, solicitudes de servicio, botón **Check-out**.
- Check-out: confirmación → muestra hora de salida; la habitación pasa a limpieza y la reserva a completada.

### Llaves digitales
- Emitir nueva llave para una estadía → muestra código de acceso (solo esta vez).
- Revocar llave (confirmación). Estados: **Activa** / **Revocada**.

## 8. Solicitudes de servicio
- **Catálogo de servicios**: nombre, código, área operativa (ej. Alimentos y Bebidas, Limpieza).
- **Nueva solicitud** (huésped o recepción): estadía, tipo de servicio, descripción (opcional, máx 1000). Éxito: estado "Registrada" + hora.
- **Bandeja de solicitudes** (staff; ideal kanban por estado): filtros por estadía y estado. Tarjeta: servicio, descripción, estado, solicitada, completada.
- Estados: **Registrada → En progreso → Completada** (también Registrada → Completada directo).
- **Atender** (Housekeeping/staff): "Iniciar" y "Completar". Al completar, campo opcional **monto a cobrar** (se carga automáticamente a la cuenta del huésped).
- Huésped: ve el estado de sus solicitudes en su portal.

## 9. Facturación (Recepción / Gerente)
- **Folio (cuenta de la estadía)**: buscar por estadía. Muestra estado (**Abierto** / **Cerrado**), total y lista de cargos (concepto, monto, fecha, si viene de una solicitud de servicio).
- **Agregar cargo**: concepto (máx 120), monto. Solo si el folio está abierto.
- **Registrar pago**: método de pago (catálogo, ej. Efectivo, Tarjeta), monto (debe ser **exactamente** el total del folio; no hay pagos parciales — prellenar el total). Resultado: estado (Pendiente / Procesado / Rechazado), referencia de la pasarela, fecha. Al pagar, el folio se cierra.
- **Emitir comprobante** para un pago procesado: **Boleta** (serie B001) o **Factura** (serie F001). Una sola vez por pago. Vista tipo comprobante imprimible: tipo, serie-número (ej. B001-00000001), total, fecha de emisión.

---

## Pantallas sugeridas
**Portal huésped:** Landing + buscador de disponibilidad · Resultados · Cotización · Checkout de reserva (con temporizador de 15 min) · Confirmación con código · Mis reservas · Detalle de reserva · Pedir servicio a la habitación · Mis solicitudes · Login / Registro.

**Panel staff:** Dashboard por rol (Recepción: llegadas de hoy, estadías activas, solicitudes pendientes; Housekeeping: habitaciones en limpieza + bandeja de solicitudes; Gerente: ocupación por estado) · Huéspedes · Reservas · Check-in · Estadías · Llaves · Tablero de habitaciones · Tipos y tarifas · Solicitudes (kanban) · Folio / Pagos / Comprobantes · Alta de staff.

## Fuera de alcance (no diseñar)
Recuperar contraseña, editar perfil, listar/editar/eliminar usuarios, gestión de roles/permisos, pagos parciales, reportes/analítica avanzada, consentimientos.

## Entregables
1. Mapa de navegación por rol.
2. Mockups de cada pantalla (desktop staff, mobile huésped) con estados vacío/carga/error.
3. Componentes base: badges de estado (con colores para cada estado listado), tablas con filtros y paginación, formularios con validaciones inline, diálogos de confirmación, toasts, tarjeta de habitación, línea de tiempo de reserva, temporizador, tarjeta de código (reserva / llave) copiable.
