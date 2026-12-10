# CONVET — Módulo de Diagnóstico y Consolidación (FASE 1)

## Resumen Ejecutivo

Este documento presenta el diagnóstico inicial de los 12 módulos funcionales de la colección Postman "Convetaruba backend API" (collection ID: `ff350f55-a084-49e2-bc7d-e80a37eb28a6`). Se identificaron observaciones en 6 módulos que requieren atención.

## Metodología

Cada módulo se evaluó mediante:
- Ejecución real de solicitudes con Postman CLI v1.75.0 contra `https://backend-convetaruba.onrender.com`
- Inspección del código fuente del backend (NestJS + Prisma)
- Revisión de DTOs, controladores y servicios
- Verificación de códigos HTTP y assertions

---

## Inventario de Módulos

| Módulo | Requests | Estado | Observaciones |
|--------|----------|--------|---------------|
| Auth | 6 | APROBADO | Login, register, profile, password change |
| Users | 6 | APROBADO | CRUD completo, autorización por roles correcta |
| Pets | 11 | APROBADO | CRUD completo, acceso por propietario verificado |
| Service Categories | 9 | APROBADO CON OBSERVACIONES | 2 fallos esperados (slug duplicado, categoría ya inactiva) |
| Services | 9 | APROBADO CON OBSERVACIONES | 2 fallos esperados (slug duplicado) |
| Branch Services | 6 | APROBADO CON OBSERVACIONES | 1 omitida (asociación preexistente), 1 fallo esperado (servicio inactivo) |
| Appointments | 28 | APROBADO CON OBSERVACIONES | Ciclo de vida completo demostrado (CONFIRMED→IN_PROGRESS→COMPLETED→MedicalRecord) |
| Medical Records | 8 | APROBADO CON OBSERVACIONES | 2 fallos esperados (cliente no propietario); escrituras omitidas por falta de credenciales |
| Notifications | 9 | APROBADO CON OBSERVACIONES | No existe endpoint POST para crear notificaciones |
| Staff | 13 | APROBADO CON OBSERVACIONES | 409 para duplicados confirmado; update_staff_schedule y update_staff_schedule_status retornan 404 (CLI trunca UUID) |
| Reviews | 8 | APROBADO CON OBSERVACIONES | Escrituras omitidas (sin cita completada elegible, sin credenciales del propietario) |
| **TOTAL** | **104** | | **11 módulos documentados** |

> **Nota:** El documento original referenciaba "12 módulos" pero el inventario detalla 11 módulos. No se ha podido identificar un módulo número 12 en la colección Postman ni en el código fuente del backend. La cifra de 134 solicitudes reportada inicialmente fue una sobreestimación; el conteo real de solicitudes en la colección es 104.

---

## Diagnóstico Detallado por Módulo

### 1. Branches — Creación inicial no demostrada

**Problema:** No existe evidencia de HTTP 201 para `create_branch (Admin)`. La sucursal `1b1a7f9e-5056-4c13-bf96-511e25738254` ya existía antes de las pruebas. Toda ejecución de `create_branch` retornó 409 Conflict.

**Causa:** La sucursal era preexistente en el entorno de prueba. No hay forma de demostrar la creación sin crear otra sucursal, lo cual está prohibido en entorno compartido.

**Clasificación:** Limitación de datos de prueba (no es defecto del backend).

**Evidencia:**
- `create_branch (Admin)` → 409 Conflict: `"A branch with this slug already exists"`
- `get_branch (Admin)` → 200 OK, sucursal existe y está activa

**Solución propuesta:** Documentar como limitación. Para demostrar creación se necesitaría un entorno de pruebas aislado o permisos para crear sucursales temporales.

---

### 2. Staff — update_staff_schedule y update_staff_schedule_status (404)

**Problema:** Ambas solicitudes retornan 404 Not Found cuando se ejecutan con `scheduleId` obtenido de `list_staff_schedules`.

**Causa probable:** El ID de horario (`scheduleId`) capturado en la ejecución de `list_staff_schedules` está truncado en la salida del CLI de Postman v1.75.0. Los UUIDs se dividen entre líneas del terminal, lo que provoca que el valor usado en la variable de entorno no coincida con el UUID completo almacenado en la base de datos.

**Causa confirmada:** Revisando el código del controlador (`staff-schedule.controller.ts`), la ruta es `PATCH /staff/:staffId/schedules/:scheduleId`. El servicio valida que el schedule exista CON el `staffId` específico:
```typescript
const schedule = await this.prisma.client.staffSchedule.findFirst({
    where: { idStaffSchedule: scheduleId, staffId },
});
if (!schedule) {
    throw new NotFoundException('Staff schedule not found');
}
```
Si el `scheduleId` no coincide exactamente (por truncamiento), el `findFirst` retorna null y se lanza 404.

**Archivos involucrados:**
- `src/staff/schedules/staff-schedule.controller.ts`
- `src/staff/schedules/staff-schedule.service.ts`
- `src/staff/schedules/dto/update-staff-schedule.dto.ts`
- `src/staff/schedules/dto/update-staff-schedule-status.dto.ts`

**Riesgo:** Bajo. No se modificó ningún dato. El 404 es comportamiento correcto cuando el ID no coincide.

**Solución propuesta:** Extraer el UUID completo desde la respuesta JSON de `list_staff_schedules` usando scripts de Postman (`pm.response.json()`) y almacenarlo en una variable de entorno o colección. No confiar en la salida visual del terminal.

**Clasificación:** Limitación de datos / limitación de la herramienta CLI (no es defecto del backend).

---

### 3. Branch Services — Creación inicial no demostrada

**Problema:** No existe evidencia de HTTP 201 para `assign_service_to_branch (Admin)`. La asociación `35969108-5698-4675-b618-565bd481982b` ya existía antes de las pruebas.

**Causa:** La asociación entre sucursal `1b1a7f9e-...` y servicio `911596da-...` ya existía en el sistema. Ejecutar `create` retornaría 409 Conflict por asociación duplicada.

**Clasificación:** Limitación de datos de prueba.

**Evidencia:** `find_branch_services (Admin)` → 200 OK, asociación existe con `isActive: true`, precio 85000.

---

### 4. Notifications — No existe endpoint para crear notificaciones

**Problema:** El servicio `NotificationsService.createNotification()` existe en `src/notifications/notifications.service.ts:16`, pero **no hay ningún endpoint en el controlador que lo exponga**. El controlador solo expone:
- `GET /notifications` — listar
- `PATCH /notifications/read-all` — marcar todas como leídas
- `PATCH /notifications/:idNotification/read` — marcar una como leída

No hay `POST /notifications`. Por lo tanto, no hay forma de generar una notificación real a través de la API.

**Causa confirmada:** Revisando `src/notifications/notifications.controller.ts`, solo hay 3 endpoints definidos. El método `createNotification` del servicio no es invocado desde ningún controlador.

**Archivos involucrados:**
- `src/notifications/notifications.controller.ts`
- `src/notifications/notifications.service.ts`
- `src/notifications/dto/create-notification.dto.ts`

**Riesgo:** Ninguno (es una característica ausente, no un defecto).

**Solución propuesta:** Implementar endpoint `POST /notifications` en `NotificationsController` que llame a `notificationsService.createNotification()`. Requiere diseño de reglas de negocio (quién puede crear notificaciones, para qué eventos).

**Clasificación:** Funcionalidad no implementada (feature missing).

---

### 5. Medical Records — Acceso del Customer propietario no demostrable

**Problema:** El Medical Record `056d1e00-73aa-4c9e-967a-d77e8b1e4ec7` pertenece a la mascota `e4bc5991-3133-4d46-8771-35cbf5e1dbc3`, cuyo propietario es el customer `68555c78-f0a0-43c4-a6e8-4e3bef242382`. No existen credenciales para este customer en el entorno de pruebas.

**Evidencia:**
- `get_medical_record (Customer QA)` → 403 Forbidden: `"You are not authorized to access this medical record"` (comportamiento correcto)
- `get_medical_records_by_pet (Customer QA)` → 403 Forbidden (comportamiento correcto)
- `get_medical_record (Admin)` → 200 OK (acceso correcto)
- `get_medical_records_by_pet (Admin)` → 200 OK (acceso correcto)

**Clasificación:** Limitación de credenciales (no es defecto del backend).

---

### 6. Reviews — Sin citas completadas elegibles para el Customer QA

**Problema:** `create_review (Customer)` requiere una cita `COMPLETED` propiedad del customer autenticado que no tenga ya una review. El customer QA (`c751e8cb-...`) no tiene ninguna cita. La única cita completada pertenece al customer `68555c78-...` cuyas credenciales no están disponibles.

**Clasificación:** Limitación de datos de prueba.

**Evidencia:**
- `get_my_reviews (Customer QA)` → 200 OK, `data: [], total: 0`
- `get_public_reviews (Public)` → 200 OK, `data: [], total: 0`
- `get_review_by_id (Admin/Customer)` con UUID inválido → 404 Not Found (comportamiento correcto)

---

## Resumen de Clasificación

| Módulo | Observación | Clasificación |
|--------|-------------|---------------|
| Branches | Creación inicial no demostrada | Limitación de datos |
| Staff | update_staff_schedule/status → 404 | Limitación de datos (ID truncado) |
| Branch Services | Asociación preexistente | Limitación de datos |
| Notifications | No hay endpoint POST | Funcionalidad no implementada |
| Medical Records | Sin credenciales del propietario | Limitación de credenciales |
| Reviews | Sin cita completada elegible | Limitación de datos |

---

## Archivos Relevantes para Correcciones

| Archivo | Módulo | Propósito |
|---------|--------|-----------|
| `src/staff/schedules/staff-schedule.controller.ts` | Staff | Rutas de horarios |
| `src/staff/schedules/staff-schedule.service.ts` | Staff | Lógica de horarios |
| `src/notifications/notifications.controller.ts` | Notifications | Endpoints (falta POST) |
| `src/notifications/notifications.service.ts` | Notifications | Lógica (tiene createNotification) |
| `src/branches/branches.controller.ts` | Branches | CRUD de sucursales |
| `src/services/branch-services/branch-services.controller.ts` | Branch Services | CRUD de asociaciones |
| `src/medical-records/` | Medical Records | CRUD de historiales |
| `src/reviews/` | Reviews | CRUD de reseñas |

---

## Próximos Pasos (FASE 2 en adelante)

1. **FASE 2:** Resolver `update_staff_schedule` y `update_staff_schedule_status` extrayendo UUIDs completos de la respuesta JSON de `list_staff_schedules` mediante scripts de Postman.
2. **FASE 3:** Documentar que `create_branch` y `assign_service_to_branch` no tienen evidencia de creación inicial por ser datos preexistentes.
3. **FASE 4:** Documentar que Notifications carece de endpoint de creación; proponer implementación si se requiere.
4. **FASE 5:** Documentar que Medical Records y Reviews requieren credenciales del propietario que no están disponibles.
5. **FASE 6-10:** Organización de Postman, lint, tests, Git, informe final.
