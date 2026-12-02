# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Comercios chicos que arrancan: kioscos, almacenes y pymes que venden y manejan stock. Confirmado por el usuario y por el plan de entrada (Essential) en PLANES.md.

## Product Purpose
Fint es un panel operativo para comercios chicos. Su trabajo principal confirmado es controlar stock: saber qué hay, qué falta y cuándo reponer. Éxito: que el comercio pueda consultar y ajustar su stock sin fricción desde el celular.

## Positioning
Confirmado por el usuario: los modos de experiencia (simple, intermedio y completo, que muestran solo lo necesario según el comercio) y los pedidos por WhatsApp (un bot que carga pedidos en el sistema).
Confirmado por el usuario: cada administrador tiene su propio agente de WhatsApp que trabaja para su comercio. El backend lo confirma: el número del remitente se resuelve a un tenant y solo accede a los datos de ese tenant (whatsappService.js).

## Operating Context
La app muestra precios en $ y en US$ según la configuración (no confirmado cuál es la moneda principal). Uso en mostrador y desde el celular, con planes mensuales (Essential desde US$2/mes, según PLANES.md).

## Capabilities and Constraints
- Multi-tenant: cada comercio tiene su propia base de productos, ventas y usuarios.
- Módulos: artículos con unidades alternativas, ventas, clientes con cuenta corriente, compras, proveedores, tesorería, presupuestos, WhatsApp y cobro con MercadoPago.
- Importación masiva de productos y ventas desde XLSX o CSV.
- Existe una build con Capacitor (iOS y Android), pero el lenguaje de diseño es web: la PWA es la superficie principal.
- Planes y límites por módulo, definidos en PLANES.md y COMPLEMENTOS.md.

## Brand Commitments
Nombre de producto: Fint (en la UI, "Fint Suite").

## Evidence on Hand
- PLANES.md y COMPLEMENTOS.md describen planes, módulos y límites.
- GUIA_DE_PRUEBAS.md y FLUJOS_CONTABLES.md documentan flujos de prueba y contables.
- Sin fotos de producto ni testimonios confirmados. No inventar casos de clientes.

## Product Principles
- Stock primero: cualquier pantalla de artículos tiene que responder rápido qué falta.
- Mostrar solo lo que el comercio usa hoy: el modo de experiencia decide qué aparece.
- Vender y ajustar stock sin pasos de más en el mostrador.
