/**
 * Contenido de la guía del panel (/admin/guia). Está escrito para quien atiende
 * la tienda: sin palabras técnicas y con los nombres exactos de los botones.
 * Si cambia una pantalla, hay que actualizar el texto acá.
 */
export type GuideLane = 'buyer' | 'system' | 'store'

export interface GuideItem {
  id: string
  title: string
  /** Una línea, la que se ve en el diagrama. */
  short: string
  /** Explicación completa, la que se abre al pasar por encima. */
  detail: string
  steps?: string[]
  /** Algo para tener en cuenta. */
  note?: string
  to?: string
  toLabel?: string
  lane?: GuideLane
  /** Fila del mapa (sólo en el recorrido de una venta). */
  row?: number
}

export const LANES: { id: GuideLane; title: string; hint: string }[] = [
  { id: 'buyer', title: 'El comprador', hint: 'Lo que hace en la tienda' },
  { id: 'system', title: 'El sistema', hint: 'Pasa solo, no tocás nada' },
  { id: 'store', title: 'Vos', hint: 'Lo que tenés que hacer' },
]

/** Recorrido de una venta, de arriba hacia abajo. */
export const SALE_FLOW: GuideItem[] = [
  {
    id: 'elige', row: 1, lane: 'buyer', title: 'Elige un producto', short: 'Lo agrega al carrito',
    detail: 'Entra a la tienda, mira las fotos y el precio, y agrega al carrito lo que quiere. Puede comprar con su cuenta o sin registrarse.',
    note: 'Solo ve los productos marcados como “Activo”.',
    to: '/admin/productos', toLabel: 'Ir a Productos',
  },
  {
    id: 'datos', row: 2, lane: 'buyer', title: 'Deja sus datos', short: 'Nombre y dirección',
    detail: 'Escribe su nombre, mail, teléfono y la dirección donde quiere recibir el paquete.',
    note: 'Si se equivoca en la dirección, el paquete va a ese lugar. Ante una dirección rara, llamalo antes de despachar.',
  },
  {
    id: 'calcula', row: 3, lane: 'system', title: 'Calcula el envío', short: 'Le pregunta a los correos',
    detail: 'El sistema le pregunta a los correos cuánto sale mandar ese paquete a esa dirección. El precio lo ponen ellos según la zona, el peso y el tamaño. Torox no le suma nada.',
    note: 'Un envío cerca puede costar casi lo mismo que uno más lejos, porque los correos cobran por zona y no por cuadra.',
  },
  {
    id: 'correo', row: 4, lane: 'buyer', title: 'Elige el correo', short: 'Ve el precio de cada uno',
    detail: 'Ve las opciones disponibles para su dirección, con el precio de cada una, y elige la que prefiere. Todas son con entrega en su casa.',
    note: 'El correo lo elige el comprador, no vos. Vos solo elegís en qué sucursal vas a dejar los paquetes.',
  },
  {
    id: 'paga', row: 5, lane: 'buyer', title: 'Paga', short: 'Con Mercado Pago',
    detail: 'Pasa a la página de Mercado Pago y paga todo junto: el producto y el envío. La plata entra en tu cuenta de Mercado Pago.',
  },
  {
    id: 'confirma', row: 6, lane: 'system', title: 'Confirma el pago', short: 'Recién acá es una venta',
    detail: 'Mercado Pago le avisa al sistema que el pago entró. En ese momento el pedido pasa a “Pago aprobado” y la venta se anota sola en Finanzas.',
    to: '/admin/pedidos', toLabel: 'Ver pedidos pagados',
  },
  {
    id: 'nopaga', row: 6, lane: 'buyer', title: 'Si no termina de pagar', short: 'No hay venta ni avisos',
    detail: 'Si cancela o le rechazan la tarjeta, no te llega nada porque no hubo venta. Puede volver a intentarlo durante 24 horas. Después el pedido se cancela solo y el producto vuelve al stock.',
    note: 'Si querés ver esos pedidos, están en Pedidos con el filtro “Sin pagar”. No los despaches.',
    to: '/admin/pedidos?status=PENDING_PAYMENT', toLabel: 'Ver pedidos sin pagar',
  },
  {
    id: 'etiqueta', row: 7, lane: 'system', title: 'Crea la etiqueta', short: 'Usa tu saldo de Envia',
    detail: 'El sistema compra el envío en Envia.com y arma la etiqueta con todos los datos. El costo se descuenta del saldo que cargaste ahí. Vos lo recuperás con lo que pagó el comprador.',
    note: 'Si no hay saldo, la venta se hace igual pero la etiqueta no sale. El mail de la venta te lo avisa.',
  },
  {
    id: 'avisa', row: 8, lane: 'system', title: 'Te avisa de la venta', short: 'Por mail y en la campana',
    detail: 'Te llega un mail con qué se vendió, a quién y adónde va. El mismo aviso aparece en la campana, arriba a la derecha del panel. El comprador también recibe un mail con la confirmación.',
  },
  {
    id: 'imprimir', row: 9, lane: 'store', title: 'Imprimí la etiqueta', short: 'Desde el pedido',
    detail: 'Es la hoja que va pegada en el paquete. Tiene la dirección y un código para que el correo sepa adónde llevarlo.',
    steps: ['Tocá el aviso de la campana, o entrá a Pedidos y abrí el pedido.', 'Bajá hasta la parte “Envío”.', 'Tocá “Imprimir etiqueta” o “Descargar PDF”.'],
    to: '/admin/pedidos', toLabel: 'Ir a Pedidos',
  },
  {
    id: 'empaquetar', row: 10, lane: 'store', title: 'Armá el paquete', short: 'Y pegale la etiqueta',
    detail: 'Poné el producto en una caja que lo proteja y pegá la etiqueta del lado de afuera, bien estirada, para que se pueda leer el código.',
    steps: ['Revisá en el pedido el producto, la cantidad y el color.', 'Cerrá bien la caja.', 'Pegá la etiqueta sin tapar el código.'],
    note: 'Usá una caja parecida a las medidas que cargaste en el producto. Si es más grande o más pesada, el correo puede cobrarte la diferencia.',
  },
  {
    id: 'llevar', row: 11, lane: 'store', title: 'Llevalo a la sucursal', short: 'Nadie lo pasa a buscar',
    detail: 'Llevá el paquete a la sucursal del correo que eligió el comprador. El envío ya está pago: solo lo entregás en el mostrador.',
    steps: ['Fijate en el pedido qué correo es.', 'Llevalo a la sucursal que elegiste para ese correo.', 'Pedí un comprobante de que lo recibieron.'],
    to: '/admin/sucursales', toLabel: 'Ver mis sucursales',
  },
  {
    id: 'enviado', row: 12, lane: 'store', title: 'Marcalo enviado', short: 'Le avisa al comprador',
    detail: 'Cuando dejaste el paquete, avisale al sistema. Es un solo botón.',
    steps: ['Abrí el pedido.', 'Buscá “Cambiar estado del pedido”.', 'Tocá “Marcar enviado”.'],
    note: 'Si te olvidás, al comprador no le llega el mail con el número para seguir su paquete.',
    to: '/admin/pedidos', toLabel: 'Ir a Pedidos',
  },
  {
    id: 'seguimiento', row: 13, lane: 'system', title: 'Manda el seguimiento', short: 'Mail al comprador',
    detail: 'El comprador recibe un mail que le dice que su pedido salió, con el número para seguirlo.',
  },
  {
    id: 'recibe', row: 14, lane: 'buyer', title: 'Recibe el paquete', short: 'Se lo llevan a la casa',
    detail: 'Con el número puede ver por dónde va. Si tiene cuenta, también lo ve en “Mis compras”. El correo se lo entrega en su domicilio.',
  },
  {
    id: 'entregado', row: 15, lane: 'store', title: 'Marcalo entregado', short: 'Cerrás la venta',
    detail: 'Cuando el paquete llegó, cerrá el pedido para saber que ya no tenés nada pendiente.',
    steps: ['Abrí el pedido.', 'Si querés confirmar por dónde va, tocá “Actualizar desde Envia”.', 'Tocá “Marcar entregado”.'],
    to: '/admin/pedidos?status=SHIPPED', toLabel: 'Ver pedidos enviados',
  },
  {
    id: 'plata', row: 16, lane: 'store', title: 'Disponé de la plata', short: 'En tu Mercado Pago',
    detail: 'La plata está en tu cuenta de Mercado Pago, menos la comisión. Cuándo la podés usar depende del plazo que elegiste ahí: en el momento o varios días después.',
    note: 'Ese plazo se cambia en Mercado Pago, no desde este panel.',
  },
]

/** Lo que hay que dejar listo una sola vez. */
export const SETUP: GuideItem[] = [
  {
    id: 'saldo', title: 'Cargá saldo en Envia', short: 'Con eso se pagan las etiquetas',
    detail: 'Envia.com es la empresa que nos conecta con los correos. Funciona como un celular prepago: cargás plata y cada etiqueta se descuenta de ahí.',
    steps: ['Entrá a envia.com con la cuenta de Torox.', 'En “Acciones rápidas”, tocá “Recargar”.', 'Para empezar, cargá lo de dos o tres envíos.'],
    note: 'Mirá el saldo cada tanto. Si llega a cero, las etiquetas dejan de salir.',
    to: 'https://envia.com', toLabel: 'Abrir Envia.com',
  },
  {
    id: 'sucursal', title: 'Elegí tu sucursal de Andreani', short: 'Donde vas a dejar los paquetes',
    detail: 'Hay que decirle al sistema en qué sucursal vas a dejar los paquetes. Se hace una vez por cada correo.',
    steps: ['Entrá a “Sucursales Envia”.', 'En “Paquetería”, elegí Andreani.', 'En “Tipo de sucursal”, elegí “Solo admisión (dejar paquetes)”.', 'Buscá en la lista la que te quede más cómoda. Están ordenadas por cercanía.', 'Tocá “Usar como origen de Andreani”. Queda marcada con una estrella.', 'Repetí lo mismo con Correo Argentino.'],
    note: 'Si cambiás de sucursal, las etiquetas que ya imprimiste siguen saliendo de la anterior.',
    to: '/admin/sucursales', toLabel: 'Ir a Sucursales',
  },
  {
    id: 'categorias-inicio', title: 'Ordená las categorías', short: 'Cámaras, cerraduras, cables…',
    detail: 'Las categorías son los estantes de la tienda. Ayudan al comprador a encontrar rápido lo que busca.',
    steps: ['Entrá a “Categorías”.', 'Tocá “Nueva categoría”.', 'Poné el nombre y una imagen, y tocá “Crear”.'],
    to: '/admin/categorias', toLabel: 'Ir a Categorías',
  },
  {
    id: 'productos-inicio', title: 'Cargá los productos', short: 'Fotos, precio y stock',
    detail: 'Cada producto necesita nombre, categoría, precio, cantidad disponible y fotos. La primera foto es la principal.',
    steps: ['Entrá a “Productos” y tocá “Nuevo producto”.', 'Completá los datos y subí las fotos.', 'Fijate que esté tildado “Activo”.', 'Tocá “Crear producto”.'],
    to: '/admin/productos', toLabel: 'Ir a Productos',
  },
  {
    id: 'medidas', title: 'Poné peso y medidas', short: 'De eso depende el precio del envío',
    detail: 'Los correos cobran según lo que pesa y mide la caja. Si no lo cargás, el sistema usa medio kilo y una caja chica, y el precio puede salir mal.',
    steps: ['Editá el producto.', 'Buscá “Datos de envío (Envia.com)”.', 'Pesá y medí el paquete ya cerrado, no solo el producto.', 'Guardá los cambios.'],
    note: 'Si ponés menos de lo real, la diferencia la terminás pagando vos.',
    to: '/admin/productos', toLabel: 'Ir a Productos',
  },
  {
    id: 'plazo', title: 'Elegí cuándo cobrar', short: 'Se define en Mercado Pago',
    detail: 'En Mercado Pago elegís si querés la plata en el momento o dentro de unos días. Cuanto antes la querés, más alta es la comisión.',
    steps: ['Entrá a mercadopago.com.ar con tu cuenta.', 'Andá a “Tu negocio” y después a “Costos”.', 'Entrá en “Checkout”, que son los cobros por internet.', 'Elegí el plazo y guardá.'],
    note: 'El plazo de la web es distinto del que tenés para cobrar con QR o con el lector.',
    to: 'https://www.mercadopago.com.ar', toLabel: 'Abrir Mercado Pago',
  },
  {
    id: 'mails', title: 'Probá los mails', short: 'Para asegurarte de que lleguen',
    detail: 'Los avisos de venta te llegan por mail. Con un botón comprobás que funcionan.',
    steps: ['Entrá a “Notificaciones”.', 'Tocá “Probar envío de mails”.', 'Revisá tu correo, también la carpeta de spam.'],
    to: '/admin/notificaciones', toLabel: 'Ir a Notificaciones',
  },
  {
    id: 'prueba', title: 'Hacé una compra real', short: 'De un producto barato',
    detail: 'Comprate algo a vos mismo, como si fueras un cliente. Es la mejor forma de ver que todo funciona de punta a punta antes de anunciar la tienda.',
    steps: ['Comprá y pagá de verdad.', 'Fijate que te lleguen el mail y el aviso de la campana.', 'Imprimí la etiqueta.', 'Si no lo vas a mandar, tocá “Anular guía”, después “Cancelar pedido”, y devolvete la plata desde Mercado Pago.'],
  },
]

/** Qué es cada pantalla del menú. `id` coincide con la dirección (/admin/<id>). */
export const SCREENS: GuideItem[] = [
  {
    id: 'dashboard', title: 'Dashboard', short: 'El resumen del negocio',
    detail: 'Es lo primero que ves al entrar: cuánto vendiste, cuántos pedidos hubo, qué productos salen más y cuáles se están quedando sin stock.',
    note: 'No se carga nada acá. Los números se arman solos.', to: '/admin', toLabel: 'Ir al Dashboard',
  },
  {
    id: 'productos', title: 'Productos', short: 'Lo que vendés',
    detail: 'Acá cargás, cambiás o sacás productos. También ponés precios, descuentos, fotos, cantidades y colores.',
    steps: ['Para cambiar algo, tocá el lápiz.', 'Para esconderlo sin borrarlo, destildá “Activo”.', 'Si viene en varios colores, usá “Agregar variante”. Cada color lleva su propio stock.', 'Con “Producto destacado” aparece en la portada.'],
    note: 'Antes que borrar un producto, conviene desactivarlo: así lo podés volver a usar.', to: '/admin/productos', toLabel: 'Ir a Productos',
  },
  {
    id: 'categorias', title: 'Categorías', short: 'Los estantes de la tienda',
    detail: 'Sirven para agrupar productos. Una categoría puede tener otras adentro, por ejemplo Cámaras y, adentro, Exterior.',
    steps: ['“Nueva categoría” crea una principal.', '“Agregar subcategoría” crea una adentro de otra.', 'El campo “Orden” define cuál aparece primero.'],
    to: '/admin/categorias', toLabel: 'Ir a Categorías',
  },
  {
    id: 'pedidos', title: 'Pedidos', short: 'La pantalla que más vas a usar',
    detail: 'Están todas las ventas. Al abrir una ves qué compraron, adónde va y la etiqueta para imprimir. Al entrar te muestra solo las pagadas.',
    steps: ['Abrí el pedido.', 'Imprimí la etiqueta.', 'Cuando lo dejás en el correo, tocá “Marcar enviado”.', 'Cuando llega, tocá “Marcar entregado”.'],
    note: '“Aprobar pago” es solo para casos especiales. Usalo únicamente si viste la plata en tu Mercado Pago, porque genera la etiqueta y gasta saldo.', to: '/admin/pedidos', toLabel: 'Ir a Pedidos',
  },
  {
    id: 'sucursales', title: 'Sucursales Envia', short: 'Dónde dejás los paquetes',
    detail: 'Un mapa con las sucursales de los correos cerca de tu local. Elegís una para Andreani y otra para Correo Argentino.',
    steps: ['Elegí el correo en “Paquetería”.', 'Buscá la sucursal en el mapa o en la lista.', 'Tocá “Usar como origen de…”.', 'Si te arrepentís, tocá “Quitar como origen”.'],
    to: '/admin/sucursales', toLabel: 'Ir a Sucursales',
  },
  {
    id: 'clientes', title: 'Clientes', short: 'Quiénes se registraron',
    detail: 'La lista de personas con cuenta en la tienda. Al tocar una ves sus datos, sus compras y cuánto gastó.',
    note: 'Si eliminás un cliente se borran también sus pedidos y sus números en Finanzas. No se puede deshacer.', to: '/admin/clientes', toLabel: 'Ir a Clientes',
  },
  {
    id: 'promociones', title: 'Promociones', short: 'Descuentos por un tiempo',
    detail: 'Sirve para hacer ofertas con fecha de inicio y de fin. El precio rebajado aparece y desaparece solo.',
    steps: ['Tocá “Nueva promoción”.', 'Elegí el tipo, por ejemplo un porcentaje.', 'Poné las fechas.', 'Elegí a qué productos o categorías se aplica.'],
    note: 'Si no elegís ningún producto, el descuento se aplica a toda la tienda. Y no uses “Envío gratis” por ahora: muestra el cartel, pero al comprador se le cobra el envío igual.', to: '/admin/promociones', toLabel: 'Ir a Promociones',
  },
  {
    id: 'usuarios', title: 'Usuarios y roles', short: 'Quién puede entrar al panel',
    detail: 'Acá decidís quién maneja la tienda. Un cliente solo compra. Un administrador o un desarrollador puede ver y cambiar todo.',
    steps: ['Buscá a la persona. Tiene que haberse registrado antes en la tienda.', 'Cambiale el rol en la lista de la derecha.', 'Pedile que cierre sesión y vuelva a entrar.'],
    note: 'Dale acceso solo a gente de mucha confianza: va a ver las ventas, la plata y los datos de los clientes.', to: '/admin/usuarios', toLabel: 'Ir a Usuarios y roles',
  },
  {
    id: 'finanzas', title: 'Finanzas', short: 'Lo que entra y lo que sale',
    detail: 'Es tu cuaderno de cuentas. Las ventas de la web se anotan solas. Vos cargás los gastos y las ventas que hagas por afuera.',
    steps: ['“Registrar gasto” para lo que pagaste: mercadería, publicidad, etiquetas.', '“Registrar ingreso” para ventas fuera de la web.', 'Con el lápiz corregís y con el tacho borrás.'],
    note: 'Las comisiones de Mercado Pago y las recargas de Envia no se anotan solas: cargalas como gasto para ver tu ganancia real.', to: '/admin/finanzas', toLabel: 'Ir a Finanzas',
  },
  {
    id: 'notificaciones', title: 'Notificaciones', short: 'Mensajes a tus clientes',
    detail: 'Mandás un mismo mensaje a todos los clientes registrados, por ejemplo una oferta. A la derecha queda lo que ya enviaste.',
    steps: ['Elegí el tipo y escribí el título y el mensaje.', 'Elegí “Solo sistema” o “Sistema y mail”.', 'Tocá “Enviar a todos los clientes”.'],
    note: 'Los mails no se pueden deshacer. Releé antes de enviar y no mandes de más, o la gente se da de baja.', to: '/admin/notificaciones', toLabel: 'Ir a Notificaciones',
  },
]

/** Problemas frecuentes y qué hacer. */
export const PROBLEMS: GuideItem[] = [
  {
    id: 'sin-etiqueta', title: 'Vendí, pero no hay etiqueta', short: 'Casi siempre es falta de saldo',
    detail: 'La venta está bien y la plata está en tu Mercado Pago. Solo falta crear la etiqueta.',
    steps: ['Entrá a envia.com y fijate si tenés saldo. Si no, recargá.', 'Volvé a Pedidos y abrí la venta.', 'Tocá “Generar guía en Envia.com”.', 'Imprimí la etiqueta.'],
    note: 'Si con saldo tampoco sale, avisale a tu desarrollador con el número de pedido.', to: '/admin/pedidos', toLabel: 'Ir a Pedidos',
  },
  {
    id: 'sin-andreani', title: 'Al comprador no le aparece Andreani', short: 'Revisá la sucursal elegida',
    detail: 'Cada correo decide si llega a esa dirección. También puede faltar que elijas tu sucursal de Andreani.',
    steps: ['Entrá a “Sucursales Envia” y fijate que haya una de Andreani con la estrella.', 'Probá una compra con otra dirección, sin pagar.', 'Si no aparece en ninguna, avisale a tu desarrollador.'],
    to: '/admin/sucursales', toLabel: 'Ir a Sucursales',
  },
  {
    id: 'dice-que-pago', title: 'Dice que pagó y no veo la venta', short: 'Buscala en Mercado Pago',
    detail: 'Lo que manda es tu cuenta de Mercado Pago, no el comprobante que te muestren.',
    steps: ['Buscá el pago en tu Mercado Pago.', 'Si está, entrá a Pedidos y elegí el filtro “Sin pagar”.', 'Abrí el pedido y tocá “Aprobar pago”.', 'Si no está, el pago no entró: no despaches nada.'],
    note: 'Si pagó en efectivo, puede tardar en acreditarse.', to: '/admin/pedidos?status=PENDING_PAYMENT', toLabel: 'Ver pedidos sin pagar',
  },
  {
    id: 'envio-caro', title: 'El envío sale muy caro', short: 'Mirá el peso y las medidas',
    detail: 'El precio lo ponen los correos. Lo que podés controlar es que el producto tenga cargado el peso y el tamaño correctos.',
    steps: ['Editá el producto.', 'Revisá “Datos de envío (Envia.com)”.', 'Usá la caja más chica que lo proteja bien.'],
    to: '/admin/productos', toLabel: 'Ir a Productos',
  },
  {
    id: 'cancelar', title: 'Tengo que cancelar una venta pagada', short: 'Son tres pasos',
    detail: 'Cancelar el pedido no devuelve la plata sola: eso se hace en Mercado Pago.',
    steps: ['Si ya hay etiqueta y no despachaste, tocá “Anular guía” para recuperar ese costo.', 'Tocá “Cancelar pedido”. El producto vuelve al stock.', 'Entrá a Mercado Pago, buscá el cobro y devolvé la plata.'],
    note: 'Anulá la guía primero: después de cancelar es fácil olvidarse.', to: '/admin/pedidos', toLabel: 'Ir a Pedidos',
  },
  {
    id: 'no-se-ve', title: 'Un producto no se ve en la tienda', short: 'Puede estar desactivado',
    detail: 'Un producto solo se muestra si está activo. Si no tiene stock, se ve pero no se puede comprar.',
    steps: ['Entrá a “Productos” y editalo.', 'Fijate que esté tildado “Activo”.', 'Revisá el stock. Si tiene colores, revisá el de cada uno.'],
    to: '/admin/productos', toLabel: 'Ir a Productos',
  },
  {
    id: 'sin-mails', title: 'No me llegan los mails', short: 'Empezá por el spam',
    detail: 'Aunque falle el mail, la venta aparece igual en la campana y en Pedidos.',
    steps: ['Mirá la carpeta de spam.', 'Entrá a “Notificaciones” y tocá “Probar envío de mails”.', 'Si aparece un error, mandáselo a tu desarrollador.'],
    to: '/admin/notificaciones', toLabel: 'Ir a Notificaciones',
  },
  {
    id: 'plata-demorada', title: 'La plata figura para otra fecha', short: 'Es el plazo de Mercado Pago',
    detail: 'No es un error. Mercado Pago te la libera según el plazo que tengas elegido para los cobros por internet.',
    steps: ['Entrá a mercadopago.com.ar.', 'Andá a “Tu negocio” y después a “Costos”.', 'En “Checkout”, elegí el plazo que prefieras.'],
    note: 'El cambio suele valer para las ventas nuevas.',
  },
  {
    id: 'pago-cancelado', title: 'Me avisa que pagaron un pedido cancelado', short: 'Hay que resolverlo a mano',
    detail: 'Es raro, pero puede pasar si alguien paga justo cuando se vence el pedido. La plata está en tu cuenta, pero no hay una venta activa.',
    steps: ['Llamá al comprador.', 'Si todavía lo quiere, pedile que haga la compra de nuevo y devolvele el primer pago.', 'Si no, devolvele la plata desde Mercado Pago.'],
  },
]
