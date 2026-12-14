

INSERT INTO categories (id, name, slug, description, parent_id) VALUES
(1,  'Salas',             'salas',             'Sofás, sillones y mesas de centro',          NULL),
(2,  'Sofás y sillones',  'sofas-y-sillones',  'Muebles para descanso y sala',                1),
(3,  'Mesas de centro',   'mesas-de-centro',   'Mesas para sala',                            1),
(4,  'Comedores',         'comedores',         'Mesas y sillas para comedor',                 NULL),
(5,  'Mesas de comedor',  'mesas-de-comedor',  NULL,                                          4),
(6,  'Sillas',            'sillas',            'Sillas para comedor',                         4),
(7,  'Recámaras',         'recamaras',         'Muebles para dormitorio',                     NULL),
(8,  'Camas',             'camas',             NULL,                                          7),
(9,  'Roperos',           'roperos',           NULL,                                          7),
(10, 'Oficina',           'oficina',           'Muebles para oficina y home office',          NULL),
(11, 'Terraza',           'terraza',           'Muebles para exterior',                       NULL);

INSERT INTO products
(id, sku, name, slug, description, category_id, price, compare_at_price, stock, material, color, width_cm, height_cm, depth_cm, weight_kg) VALUES
(1, 'SALA-SOFA-BOSTON',   'Sofá 3 plazas Boston',       'sofa-3-plazas-boston',
 'Sofá de 3 plazas con estructura de madera de pino y tapiz de tela suave al tacto. Ideal para salas familiares.',
 2, 450.00, 520.00, 6,  'Madera de pino y tela', 'Gris',      210, 90, 95,  58.5),
(2, 'SALA-SALA-OSLO',     'Sala modular Oslo',         'sala-modular-oslo',
 'Sala modular de 4 piezas reconfigurable, con cojines de espuma de alta densidad y fundas lavables.',
 2, 780.00, NULL,    3,  'Madera y tela',        'Beige',     280, 85, 180, 92.0),
(3, 'SALA-MESA-ROBLE',    'Mesa de centro Roble',      'mesa-de-centro-roble',
 'Mesa de centro de madera de roble con acabado natural y estante inferior para revistas.',
 3, 175.00, NULL,     10, 'Madera de roble',      'Natural',   110, 45, 60,  18.0),
(4, 'COMEDOR-VERACRUZ',   'Comedor Cuenca 6 sillas',  'comedor-cuenca-6-sillas',
 'Juego de comedor de madera maciza con mesa para 6 personas y sillas tapizadas.',
 5, 640.00, 710.00, 4, 'Madera maciza',        'Café oscuro', 180, 76, 90,  75.0),
(5, 'RECAMARA-CAMA-QUITO',  'Cama matrimonial Quito','cama-matrimonial-quito',
 'Base de cama de madera con cabecera acolchada. Colchón vendido por separado.',
 8, 495.00, NULL,     5,  'Madera y tela',        'Gris claro', 160, 100, 200, 45.0),
(6, 'RECAMARA-ROP-NOGAL','Ropero 3 puertas Nogal',    'ropero-3-puertas-nogal',
 'Ropero con 3 puertas, espejo central y cajón inferior. Acabado color nogal.',
 9, 340.00, NULL,     7,  'MDF con chapa',        'Nogal',      150, 190, 55,  68.0),
(7, 'OFICINA-ESC-DENVER', 'Escritorio industrial Denver','escritorio-industrial-denver',
 'Escritorio de 1.40 m con estructura metálica y cubierta de madera. Estilo industrial.',
 10, 215.00, NULL,    8,  'Metal y madera',       'Negro / Café', 140, 75, 60,  25.0),
(8, 'OFICINA-SILLA-PUEBLA','Silla ergonómica Guayaquil',  'silla-ergonomica-guayaquil',
 'Silla de oficina ergonómica con soporte lumbar, malla transpirable y base con ruedas.',
 10, 160.00, 195.00, 12, 'Malla y metal',        'Negro',     65,  110, 65,  12.5),
(9, 'SALA-MECEDORA-LOJA','Mecedora de madera Loja','mecedora-de-madera-loja',
 'Mecedora artesanal de madera con asiento tejido. Fabricada por artesanos de Loja.',
 2, 145.00, NULL,     0,  'Madera y mimbre',      'Natural',   70,  95, 85,  9.0),
(10,'TERRAZA-JARDIN-SALINAS','Juego de jardín Salinas',  'juego-de-jardin-salinas',
 'Juego de 4 piezas para exteriores: 2 sillones, sofá y mesa. Tejido de ratán sintético resistente al sol.',
 11, 385.00, NULL,    2,  'Ratán sintético',      'Café',      220, 80, 75,  35.0);

INSERT INTO product_images (product_id, url, alt_text, position, is_main) VALUES
(1,  '/img/productos/sofa-boston-1.jpg',      'Sofá Boston vista frontal',      0, 1),
(1,  '/img/productos/sofa-boston-2.jpg',      'Sofá Boston vista lateral',      1, 0),
(2,  '/img/productos/sala-oslo-1.jpg',        'Sala modular Oslo',              0, 1),
(3,  '/img/productos/mesa-roble-1.jpg',       'Mesa de centro Roble',           0, 1),
(4,  '/img/productos/comedor-cuenca-1.jpg', 'Comedor Cuenca con 6 sillas',   0, 1),
(5,  '/img/productos/cama-quito-1.jpg',   'Cama Quito con cabecera',    0, 1),
(6,  '/img/productos/ropero-nogal-1.jpg',     'Ropero Nogal 3 puertas',         0, 1),
(7,  '/img/productos/escritorio-denver-1.jpg','Escritorio Denver',              0, 1),
(8,  '/img/productos/silla-guayaquil-1.jpg',     'Silla ergonómica Guayaquil',        0, 1),
(9,  '/img/productos/mecedora-loja-1.jpg',    'Mecedora Loja',             0, 1),
(10, '/img/productos/jardin-salinas-1.jpg',  'Juego de jardín Salinas',       0, 1);

INSERT INTO customers (id, full_name, email, phone, password_hash) VALUES
(1, 'Ana García López',  'ana.garcia@example.com',  '55 1234 5678', 'DEMO_HASH_NO_USAR_1'),
(2, 'Luis Ramírez Soto', 'luis.ramirez@example.com','33 8765 4321', 'DEMO_HASH_NO_USAR_2'),
(3, 'María Torres Díaz', 'maria.torres@example.com', '81 5555 0000', 'DEMO_HASH_NO_USAR_3');

INSERT INTO customers (id, full_name, email, phone, password_hash, role) VALUES
(4, 'Administrador Reyes', 'admin@muebleria-reyes.com', NULL,
 'scrypt:6d33c0200059dd0d7e7dc0419c966797:e95a3404d02188298fcab2de3da2a74526e05f2c5d3a83b30cac0134d942f74c50db5d6e769ebda9a7edf96d5e75c24ca26aa6ffe406de912420c377d57511f6',
 'admin');

INSERT INTO addresses (id, customer_id, label, street, exterior_number, neighborhood, city, state, postal_code, is_default) VALUES
(1, 1, 'Casa',    'Av. Amazonas',         '123', 'Centro Histórico', 'Quito',     'Pichincha', '170401', 1),
(2, 2, 'Casa',    'Calle 9 de Octubre',   '45',  'Centro',           'Guayaquil', 'Guayas',    '090150', 1),
(3, 3, 'Trabajo', 'Av. Solano',           '910', 'Centro',           'Cuenca',    'Azuay',     '010150', 1);

INSERT INTO orders (id, customer_id, status, shipping_address_id, subtotal, shipping_cost, total, notes, created_at) VALUES
(1, 1, 'pagado',    1, 625.00, 25.00, 650.00, 'Entregar sábado por la mañana', '2026-11-20 15:30:00'),
(2, 2, 'enviado',   2, 640.00,  0.00, 640.00, NULL,                           '2026-11-28 10:00:00'),
(3, 3, 'pendiente', 3,  500.00, 15.00, 515.00, 'Llamar antes de entregar',      '2026-12-05 18:45:00');

INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES
(1, 1, 1,  450.00),
(1, 3, 1,  175.00),
(2, 4, 1, 640.00),
(3, 6, 1,  340.00),
(3, 8, 1,  160.00);

INSERT INTO reviews (product_id, customer_id, rating, comment, created_at) VALUES
(1, 1, 5, 'Muy cómodo y llegó en perfectas condiciones.',           '2026-12-01 09:15:00'),
(4, 2, 4, 'Excelente calidad de la madera; el envío tardó una semana.', '2026-12-08 13:40:00'),
(1, 2, 4, 'Buen sofá, el color es un poco más oscuro que en la foto.',   '2026-12-10 17:20:00');

INSERT INTO design_tokens (category, token, value, description, sort_order) VALUES
('color', 'carbon', '#292722', 'Texto principal y fondos oscuros',      1),
('color', 'nogal',  '#69452F', 'Acento principal (madera)',            2),
('color', 'bosque', '#35483B', 'Acento secundario (verde)',            3),
('color', 'marfil', '#E8DDC9', 'Fondo base claro',                     4),
('color', 'arena',  '#B89B70', 'Neutro cálido: bordes y detalles',     5);
