# CONVET — Roadmap de Desarrollo (FASE 10)

## 1. Estado Actual del Proyecto

### Backend (`backend-convetaruba`)
- **Tecnología:** NestJS 12 + Prisma 7.10.0 + PostgreSQL (Neon) + TypeScript
- **Despliegue:** Render (`https://backend-convetaruba.onrender.com`)
- **Módulos implementados (11):** Auth, Users, Pets, Service Categories, Services, Branch Services, Staff, Appointments, Notifications, Medical Records, Reviews
- **Autenticación:** JWT con roles CUSTOMER, STAFF, ADMIN
- **Validación de estado:** Build aprobado, lint aprobado (warnings sin errores), 679 pruebas unitarias pasando (0 fallos en el proyecto principal)
- **Estado de Git:** Rama `main`, sincronizada con `origin/main`, sin cambios pendientes (salvo `docs/` sin trackear)

### Frontend (`convet-website`)
- **Tecnología:** Next.js 16.4.5, React 19.2.8, TypeScript, pnpm
- **Despliegue:** No confirmado (repositorio independiente)
- **Páginas del cliente (portal):** Citas, historiales médicos, notificaciones, mascotas, perfil, reseñas, configuración, reserva, sign-in, sign-up
- **Páginas del staff:** Clientes, inventario, notificaciones, pacientes, visitas, horario
- **Páginas públicas:** Servicios, contacto
- **Autenticación:** Sign-in, sign-up, verificación de email, contraseña de dos pasos
- **Cliente API:** Capa tipada con contratos Zod para todos los módulos del backend
- **Estado de Git:** Rama `feat/auth-backend-integration`, sincronizada con `origin/feat/auth-backend-integration`, árbol limpio

## 2. Funcionalidades Completas (Implementadas y Operativas)

| Módulo | Funcionalidades | Backend | Frontend |
|--------|-----------------|---------|----------|
| Auth | Login, registro, cambio de contraseña, perfil | ✅ | ✅ (sign-in, sign-up, verify-email, two-step-verification, forgot-password) |
| Users | CRUD, acceso por roles, cambio de email | ✅ | ✅ (profile, settings) |
| Pets | CRUD, acceso por propietario | ✅ | ✅ (mascotas del cliente, agregar mascota) |
| Service Categories | CRUD (Admin/Staff), consulta pública | ✅ | ✅ (catálogo público) |
| Services | CRUD (Admin/Staff), consulta publicada | ✅ | ✅ (catálogo de servicios) |
| Branch Services | Asignar servicio a sucursal, precio, estado | ✅ | ✅ (panel admin de servicios) |
| Staff | CRUD staff, asignar a sucursal, horarios | ✅ | ✅ (panel staff) |
| Appointments | Ciclo de vida completo: crear, confirmar, rechazar, cancelar, iniciar, completar, reprogramar, cambiar veterinario | ✅ | ✅ (reserva, citas del cliente) |
| Medical Records | Consultar por ID, por mascota, actualizar | ✅ | ✅ (historiales médicos) |
| Notifications | Listar, marcar como leída, marcar todas como leídas | ✅ | ✅ (notificaciones cliente y staff) |
| Reviews | Crear, consultar propias, consultar públicas, actualizar, moderar (Admin) | ✅ | ✅ (reseñas) |

**Nota:** "Completo" significa que el código existe y las pruebas funcionales ejecutadas retornaron los códigos HTTP esperados. Algunas operaciones de escritura no pudieron probarse por falta de datos de prueba (citas completadas, credenciales del propietario), no por defectos del backend.

## 3. Funcionalidades Pendientes

### Backend
| Funcionalidad | Módulo | Estado | Motivo |
|---------------|--------|--------|--------|
| `POST /notifications` (crear notificación) | Notifications | No implementado | El servicio `createNotification()` existe en `notifications.service.ts` pero el controlador no expone ningún endpoint POST. Solo existen GET, PATCH read-all, PATCH read-by-id. |
| `create_branch (Admin)` HTTP 201 | Branches | Sucursal preexistente | La sucursal `1b1a7f9e-5056-4c13-bf96-511e25738254` ya existía; ejecutar create_branch retorna 409 Conflict. No se puede demostrar creación sin una sucursal nueva. |
| `create_review (Customer)` | Reviews | Sin cita completada elegible | El customer QA (`c751e8cb-...`) no tiene citas completadas. La única cita completada pertenece a otro customer cuyo ID y credenciales no están disponibles. |

### Frontend
| Funcionalidad | Módulo | Estado | Motivo |
|---------------|--------|--------|--------|
| `createNotification` | Notifications | No implementado | No existe endpoint POST `/notifications` en el backend. El frontend tiene `notifications.api.ts` pero sin función de creación. |
| `createReview` | Reviews | Parcial | El endpoint existe en el frontend y el backend, pero no se puede ejecutar porque el QA customer no tiene citas completadas. |
| `updateReview` | Reviews | Parcial | No hay reviews existentes para actualizar. |
| `moderateReview` | Reviews | Parcial | No hay reviews existentes para moderar. |

### Integración Frontend/Backend
| Integración | Estado | Brecha |
|-------------|--------|--------|
| `getNotificationsPage` | Conectado | Backend GET + frontend API funcionan |
| `markNotificationRead` / `markAllNotificationsRead` | Conectado | Backend PATCH + frontend API funcionan |
| `createNotification` | **No conectado** | Backend no tiene endpoint POST; frontend no tiene función |
| `createReview` | Conectado | Backend POST + frontend API existen, pero no se pueden probar sin cita completada del cliente autenticado |
| `updateReview` / `moderateReview` | Conectado | Backend PATCH + frontend API existen, pero no hay reviews existentes para probar |
| `getBranchServices` | Conectado | Backend GET + frontend API funcionan |
| `getStaffBranches` / `assignStaffToBranch` | Conectado | Backend endpoints existen, funcionan para Admin |
| `getBranchVets` | Conectado | Backend tiene endpoint, funciona para Admin |

## 7. Problemas y Bloqueos Confirmados

| Problema | Módulo | Naturaleza | Gravedad | Evidencia |
|----------|--------|-----------|----------|
| No existe endpoint `POST /notifications` | Notifications | Funcionalidad ausente | Medio | El controlador solo expone GET y PATCH. El servicio `createNotification()` existe pero no se invoca desde ningún endpoint. |
| Postman CLI v1.75.0 trunca UUID con 2 variables de ruta | Staff (`update_staff_schedule`, `update_staff_schedule_status`) | Limitación de herramienta de prueba | Bajo | El CLI envía UUIDs truncados cuando hay dos path variables en la URL. El backend es correcto; el problema está en el cliente de pruebas. |
| Sin credenciales de Customer propietario | Medical Records | Limitación de datos | Medio | No se puede probar acceso positivo del customer propietario del Medical Record `056d1e00-...`. |
| Sin citas completadas para el Customer QA | Reviews | Limitación de datos | Medio | El QA customer no tiene citas completadas. La única cita completada pertenece a otro customer. |
| Sin evidencia de HTTP 201 para `create_branch` | Branches | Limitación de datos | Medio | La sucursal ya existía antes de las pruebas. |

## 8. Dependencias y Riesgos

| Dependencia | Riesgo | Mitigación |
|-------------|--------|------------|
| Backend en Render | Despliegue externo, no controlado localmente | Verificar disponibilidad antes de pruebas |
| Variables de entorno (JWT_SECRET, DATABASE_URL) | No accesibles para revisión | No modificar, trabajar con lo existente |
| Horarios de veterinario necesarios para crear citas | Sin horario disponible no se pueden crear citas | Crear horarios de staff en pruebas funcionales |
| Clientes y mascotas existentes necesarias para citas | Datos de prueba limitados | Usar registros existentes o crear en entorno aislado |
| `createNotification` sin endpoint | No hay forma de generar notificaciones desde la API | Implementar endpoint POST en el controlador |

## 9. Priorización de Funcionalidades

| Prioridad | Funcionalidad | Módulo | Justificación |
|-----------|---------------|--------|---------------|
| 1 | Endpoint `POST /notifications` | Notifications | Funcionalidad ausente completa. El servicio existe pero no hay forma de invocarlo vía HTTP. Bloquea el uso completo de notificaciones desde el frontend. |
| 2 | `create_review (Customer)` | Reviews | Requiere cita completada propiedad del cliente autenticado. Bloqueado por falta de datos de prueba, no por defecto de código. |
| 3 | `update_staff_schedule` / `update_staff_schedule_status` | Staff | Bloqueado por limitación de Postman CLI v1.75.0 (truncamiento de UUID con dos path variables). No es defecto del backend. |
| 4 | `create_branch (Admin)` | Branches | Sucursal preexistente. Requiere entorno aislado para demostrar creación. |
| 5 | `create_service_category` / `create_service` | Service Categories / Services | Ya demostrados como 400 (slug duplicado). No requieren acción. |

## 10. Roadmap por Fases (5 fases)

### Fase 1: Notifications — Endpoint de Creación (Semana 1)
**Objetivo:** Implementar endpoint `POST /notifications` para permitir crear notificaciones desde el backend.

**Funcionalidades:**
- Endpoint `POST /notifications` en `NotificationsController`
- Uso del DTO `CreateNotificationDto` existente
- Validación de autenticación y roles (Admin/Staff pueden crear notificaciones)
- Pruebas unitarias para el nuevo endpoint

**Archivos afectados:**
- `src/notifications/notifications.controller.ts` — agregar endpoint POST
- `src/notifications/notifications.service.ts` — ya existe `createNotification()`, no requiere cambios
- `src/notifications/dto/create-notification.dto.ts` — ya existe, no requiere cambios

**Dependencias:** Ninguna (usa servicio y DTO existentes)

**Criterios de aceptación:**
- `POST /notifications` retorna 201 Created
- Notificación se crea en base de datos con los campos correctos
- Solo roles autorizados (Admin, Staff) pueden crear notificaciones
- Pruebas unitarias pasando

**Cron:** 1 semana

---

### Fase 2: Reviews — Creación y Gestión (Semana 2)
**Objetivo:** Habilitar pruebas funcionales de creación, actualización y moderación de reviews.

**Funcionalidades:**
- Probar `create_review (Customer)` con una cita completada elegible
- Probar `update_review (Customer)`
- Probar `moderate_review (Admin)`

**Archivos afectados:** Ningún cambio de código necesario (ya existen endpoints y frontend)

**Dependencias:** Cita completada propiedad del customer autenticado. Requiere credenciales del customer propietario o una cita completada asignada al QA customer.

**Criterios de aceptación:**
- `create_review` retorna 201 Created con estado PENDING
- `update_review` retorna 200 OK con estado PENDING
- `moderate_review` retorna 200 OK con estado APPROVED/HIDDEN
- `get_public_reviews` muestra reviews APPROVED

**Cron:** 1 semana

---

### Fase 3: Staff Schedules y Branch Services (Semana 3)
**Objetivo:** Completar operaciones de horarios de staff y servicios de sucursal.

**Funcionalidades:**
- `update_staff_schedule (Admin)` con UUID completo de schedule
- `update_staff_schedule_status (Admin)` con UUID completo de schedule
- `assign_service_to_branch (Admin)` en entorno aislado (evitar duplicado)

**Archivos afectados:** Ningún cambio de código necesario (las operaciones ya existen)

**Dependencias:** UUIDs completos de schedules (no truncados por CLI); entorno de pruebas aislado para crear sucursal.

**Criterios de aceptación:**
- `update_staff_schedule` retorna 200 OK con cambios persistidos
- `update_staff_schedule_status` retorna 200 OK con cambio de estado
- `assign_service_to_branch` retorna 201 Created en entorno aislado

**Cron:** 1 semana

---

### Fase 4: Integración Frontend-Backend (Semana 4-5)
**Objetivo:** Verificar que todos los flujos funcionen end-to-end desde el frontend.

**Funcionalidades:**
- Flujo completo de reserva: buscar servicio → elegir horario → crear cita → confirmar → completar
- Flujo de review: cita completada → crear review → moderar → publicar
- Flujo de notificaciones: crear notificación → recibir en cliente → marcar como leída

**Archivos afectados:** Ningún cambio de código (usuarios existentes)

**Dependencias:** Todas las fases anteriores.

**Criterios de aceptación:**
- Reserva completa funciona de principio a fin
- Review se crea y aparece en público tras moderación
- Notificación creada se recibe y marca como leída

**Cron:** 2 semanas

---

### Fase 5: Mejoras Técnicas y Pulido (Semana 6)
**Objetivo:** Mejoras técnicas no críticas.

**Funcionalidades:**
- Agregar scripts `pm.test()` a solicitudes de Postman para automatizar assertions
- Mejorar cobertura de pruebas en endpoints con menor cobertura
- Documentar endpoints en Postman con ejemplos

**Archivos afectados:** Copias temporales de colección Postman para pruebas

**Criterios de aceptación:**
- Al menos un script `pm.test()` por endpoint crítico
- Cobertura de pruebas funcionales > 90%

**Cron:** 1 semana

---

## 11. Criterios de Aceptación por Fase

| Fase | Criterio de Aceptación Principal |
|------|----------------------------------|
| 1 | `POST /notifications` retorna 201 Created, notificación creada en base de datos, solo Admin/Staff pueden crear |
| 2 | `create_review` retorna 201, `update_review` retorna 200, `moderate_review` retorna 200, review aparece en público tras APPROVED |
| 3 | `update_staff_schedule` retorna 200 OK, `update_staff_schedule_status` retorna 200 OK, `assign_service_to_branch` retorna 201 en entorno aislado |
| 4 | Reserva completa funciona, review se crea y aparece en público tras moderación, notificación creada se recibe y marca como leída |
| 5 | Al menos un script `pm.test()` por endpoint crítico, cobertura de pruebas funcionales > 90% |

## 12. Estrategia de Pruebas

| Tipo | Herramienta | Alcance |
|------|-------------|---------|
| Unitarias | Vitest (backend) | 679 tests existentes, mantener y agregar para nuevos endpoints |
| Integración | Postman CLI | Probar endpoints con datos reales |
| E2E | Flujo manual reservar → completar → revisar → notificar | Validar flujos completos |
| Contrato | Zod schemas en frontend | Validar que respuestas del backend coincidan con tipos esperados |

## 13. Primera Fase Recomendada y Justificación

**Fase 1: Notifications — Endpoint de Creación**

**Justificación:**
1. Es el único módulo con una funcionalidad claramente ausente (no existe endpoint `POST /notifications`)
2. El servicio `createNotification()` ya existe en el backend, solo falta exponerlo vía HTTP
3. Es independiente de otros módulos (no depende de citas, usuarios o datos de prueba)
4. Es de bajo riesgo (solo agregar un endpoint, no modificar lógica existente)
5. Habilita el uso completo de notificaciones desde el frontend, que ya tiene la capa de cliente preparada (`notifications.api.ts` con `getNotificationsPage`, `markNotificationRead`, `markAllNotificationsRead`)

**Archivos y módulos afectados inicialmente:**
- `src/notifications/notifications.controller.ts` — agregar endpoint `POST /notifications`
- `src/notifications/notifications.service.ts` — ya existe `createNotification()`, no requiere cambios
- `src/notifications/dto/create-notification.dto.ts` — ya existe, puede reutilizarse
- `src/notifications/notifications.module.ts` — ya incluye el componente, no requiere cambios

## 10. Estado Actual del Proyecto — Resumen

| Área | Estado |
|------|--------|
| Backend | **Funcional** — 11 módulos, 104 requests, 679 tests pasando |
| Frontend | **Funcional** — Next.js 16, capa de API tipada, páginas cliente y staff |
| Integración | **Funcional** — Frontend consume backend mediante API client tipado |
| Colección Postman | **104 requests, 87 ejecutadas** — cobertura funcional alta |
| Documentación QA | **Actualizada** — diagnóstico y estado documentados |

## 11. Conclusión

El proyecto CONVET está en un estado **maduro y funcional**. El backend tiene todos los módulos principales implementados y probados. El frontend tiene la capa de consumo completa. Las principales oportunidades de mejora son:

1. **Implementar `POST /notifications`** — el único gap funcional claro
2. **Completar pruebas de escritura** en Reviews y Medical Records — requieren datos de prueba
3. **Mejorar cobertura de Postman** con scripts `pm.test()`

La primera fase recomendada es **implementar el endpoint de creación de notificaciones**, ya que es la única funcionalidad claramente ausente, no depende de otros módulos, y es de bajo riesgo.
