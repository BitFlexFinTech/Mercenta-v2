-- Mercenta Partners — Vendor Portal demo seed.
-- EVERY row here is is_demo = true. Nothing in this file can ever appear in Live Mode,
-- because every RLS policy for a real session requires is_demo = false.
-- Idempotent: fixed ids + ON CONFLICT DO NOTHING.

insert into portal.brands (id, name, legal_name, status, is_demo) values
  ('11111111-1111-4111-8111-111111111111', 'RCL Foods',   'RCL Foods Ltd',              'active', true),
  ('22222222-2222-4222-8222-222222222222', 'Manning Impex', 'Manning Impex Ltd',         'active', true),
  ('33333333-3333-4333-8333-333333333333', 'O Positiv',   'O Positiv Ltd',              'active', true),
  ('99999999-9999-4999-8999-999999999999', 'RCL Foods Ltd', 'RCL Foods Ltd (live)',     'active', false)
on conflict (id) do nothing;

insert into portal.purchase_orders
  (id, po_number, brand_id, order_date, delivery_window_start, delivery_window_end,
   ordered_units, accepted_units, wholesale_total_gbp, status, is_demo) values
  ('a1000000-0000-4000-8000-000000000001', 'PO-UK-1041', '11111111-1111-4111-8111-111111111111', '2026-12-01', '2026-12-08', '2026-12-15', 4800, 4560, 18420.00, 'new',       true),
  ('a1000000-0000-4000-8000-000000000002', 'PO-UK-1038', '11111111-1111-4111-8111-111111111111', '2026-11-24', '2026-12-01', '2026-12-08', 2400, 2400,  9360.00, 'confirmed', true),
  ('a1000000-0000-4000-8000-000000000003', 'PO-UK-1033', '11111111-1111-4111-8111-111111111111', '2026-11-17', '2026-11-24', '2026-12-01', 3600, 3480, 14100.00, 'shipped',   true),
  ('a1000000-0000-4000-8000-000000000004', 'PO-UK-1027', '11111111-1111-4111-8111-111111111111', '2026-11-03', '2026-11-10', '2026-11-17', 1200, 1200,  4680.00, 'closed',    true),
  ('a1000000-0000-4000-8000-000000000005', 'PO-UK-1042', '22222222-2222-4222-8222-222222222222', '2026-12-02', '2026-12-09', '2026-12-16', 1800, 1620,  7290.00, 'new',       true),
  ('a1000000-0000-4000-8000-000000000006', 'PO-UK-1036', '22222222-2222-4222-8222-222222222222', '2026-11-20', '2026-11-27', '2026-12-04', 3000, 3000, 12150.00, 'shipped',   true),
  ('a1000000-0000-4000-8000-000000000007', 'PO-UK-1043', '33333333-3333-4333-8333-333333333333', '2026-12-03', '2026-12-10', '2026-12-17', 5400, 5100, 21600.00, 'new',       true),
  ('a1000000-0000-4000-8000-000000000008', 'PO-UK-1039', '33333333-3333-4333-8333-333333333333', '2026-11-26', '2026-12-03', '2026-12-10', 2100, 2100,  8400.00, 'confirmed', true)
on conflict (id) do nothing;

insert into portal.purchase_order_lines
  (id, po_id, asin, sku_title, units_ordered, units_accepted, unit_price_gbp, is_demo) values
  ('b1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'B0C4T9K1AA', 'Nuttall''s Sugar Free Syrup 500ml', 2400, 2280, 3.85, true),
  ('b1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000001', 'B0C4T9K1AB', 'Nuttall''s Strawberry Jam 450g',    2400, 2280, 3.82, true),
  ('b1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000002', 'B0C4T9K1AC', 'Nuttall''s Smooth Peanut Butter 1kg', 1200, 1200, 3.90, true),
  ('b1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000002', 'B0C4T9K1AD', 'Nuttall''s Tomato Sauce 700ml',     1200, 1200, 3.90, true),
  ('b1000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000003', 'B0C4T9K1AE', 'Nuttall''s Chutney 470g',           1800, 1740, 3.92, true),
  ('b1000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000003', 'B0C4T9K1AF', 'Nuttall''s Mayonnaise 750ml',       1800, 1740, 3.91, true),
  ('b1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000005', 'B0B7M2X4CA', 'Manning Impex Basmati Rice 5kg',   900,  810,  4.05, true),
  ('b1000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000005', 'B0B7M2X4CB', 'Manning Impex Toor Dal 2kg',       900,  810,  4.05, true),
  ('b1000000-0000-4000-8000-000000000009', 'a1000000-0000-4000-8000-000000000006', 'B0B7M2X4CC', 'Manning Impex Atta Flour 10kg',   1500, 1500, 4.05, true),
  ('b1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000006', 'B0B7M2X4CD', 'Manning Impex Ghee 1kg',          1500, 1500, 4.05, true),
  ('b1000000-0000-4000-8000-000000000011', 'a1000000-0000-4000-8000-000000000007', 'B0D1P8V2EA', 'FLO PMS Gummy Vitamin 60ct',      2700, 2550, 4.00, true),
  ('b1000000-0000-4000-8000-000000000012', 'a1000000-0000-4000-8000-000000000007', 'B0D1P8V2EB', 'FLO Bloat Relief 30ct',           2700, 2550, 4.00, true),
  ('b1000000-0000-4000-8000-000000000013', 'a1000000-0000-4000-8000-000000000008', 'B0D1P8V2EC', 'FLO Hormone Balance 60ct',        1050, 1050, 4.00, true),
  ('b1000000-0000-4000-8000-000000000014', 'a1000000-0000-4000-8000-000000000008', 'B0D1P8V2ED', 'FLO Immunity Gummies 60ct',       1050, 1050, 4.00, true)
on conflict (id) do nothing;

insert into portal.shipments
  (id, asn_id, brand_id, po_id, carrier, tracking_number, destination_fc, status, pod_url, is_demo) values
  ('c1000000-0000-4000-8000-000000000001', 'ASN-UK-3301', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000003', 'DHL', 'JD0002251234567890', 'BHX4', 'delivered',  '/pod/ASN-UK-3301.pdf', true),
  ('c1000000-0000-4000-8000-000000000002', 'ASN-UK-3302', '11111111-1111-4111-8111-111111111111', 'a1000000-0000-4000-8000-000000000002', 'DHL', 'JD0002251234567891', 'MAN1', 'in_transit', null,                   true),
  ('c1000000-0000-4000-8000-000000000003', 'ASN-UK-3303', '22222222-2222-4222-8222-222222222222', 'a1000000-0000-4000-8000-000000000006', 'DHL', 'JD0002251234567892', 'LTN4', 'in_transit', null,                   true),
  ('c1000000-0000-4000-8000-000000000004', 'ASN-UK-3304', '33333333-3333-4333-8333-333333333333', null,                                   'DHL', 'JD0002251234567893', 'BHX4', 'booked',     null,                   true)
on conflict (id) do nothing;

insert into portal.claim_cases
  (id, claim_id, brand_id, type, asin, reason_code, amount_gbp, resolution_status, is_demo) values
  ('d1000000-0000-4000-8000-000000000001', 'CB-2026-0451', '11111111-1111-4111-8111-111111111111', 'Shortage', 'B0C4T9K1AA', 'MISSING_UNITS',    412.50, 'open',        true),
  ('d1000000-0000-4000-8000-000000000002', 'CB-2026-0447', '11111111-1111-4111-8111-111111111111', 'Return',   'B0C4T9K1AB', 'CUSTOMER_DAMAGE', 289.00, 'disputed',    true),
  ('d1000000-0000-4000-8000-000000000003', 'CB-2026-0439', '22222222-2222-4222-8222-222222222222', 'Co-Op',    'B0B7M2X4CA', 'COOP_ADVERTISING', 640.00, 'recovered',   true),
  ('d1000000-0000-4000-8000-000000000004', 'CB-2026-0455', '33333333-3333-4333-8333-333333333333', 'Shortage', 'B0D1P8V2EA', 'SHORT_SHIPPED',    198.75, 'open',        true),
  ('d1000000-0000-4000-8000-000000000005', 'CB-2026-0431', '33333333-3333-4333-8333-333333333333', 'Return',   'B0D1P8V2EB', 'NOT_AS_DESCRIBED',  96.40, 'written_off', true)
on conflict (id) do nothing;

insert into portal.catalog_skus
  (id, brand_id, asin, product_title, ean_upc, wholesale_price_gbp, case_pack_qty, carton_weight_kg, hs_code, review_status, is_demo) values
  ('e1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'B0C4T9K1AA', 'Nuttall''s Sugar Free Syrup 500ml', '6001240100011', 3.85, 12,  7.200, '21069098', 'Approved',                true),
  ('e1000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'B0C4T9K1AB', 'Nuttall''s Strawberry Jam 450g',    '6001240100028', 3.82, 12,  6.800, '20079950', 'Approved',                true),
  ('e1000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'B0B7M2X4CA', 'Manning Impex Basmati Rice 5kg',    '8901234567890', 4.05,  4, 20.100, '10063021', 'Pending Mercenta Review', true),
  ('e1000000-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333333', 'B0D1P8V2EA', 'FLO PMS Gummy Vitamin 60ct',        '8500000000017', 4.00, 24,  3.400, '21069092', 'Approved',                true)
on conflict (id) do nothing;

insert into portal.admin_emails
  (id, direction, from_email, to_email, subject, body, template_key, status, is_demo) values
  ('f1000000-0000-4000-8000-000000000001', 'sent', 'hello@mercenta.co.uk', 'orders@rclfoods.co.uk',     'New Amazon UK Purchase Order PO-UK-1041', 'A new purchase order has been received from Amazon UK Vendor Central. Please confirm by 16 Dec 2026.', 'new_po_alert', 'sent', true),
  ('f1000000-0000-4000-8000-000000000002', 'sent', 'hello@mercenta.co.uk', 'supply@manningimpex.co.uk', 'Your SKU submission has been approved',   'Manning Impex Basmati Rice 5kg has been approved for Amazon UK listing.',                              'sku_approval', 'sent', true)
on conflict (id) do nothing;