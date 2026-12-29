INSERT INTO events (id, title, category, venue, date, base_price, capacity, tickets_sold, description) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Astana Jazz Evening', 'concert', 'Central Concert Hall', '2027-02-12', 8000, 900, 412, 'Seed record added by Amina Tazhibayeva, SE-2522'),
  ('00000000-0000-4000-8000-000000000002', 'Winter Hockey Derby', 'sport', 'Barys Arena', '2027-01-23', 3500, 11000, 7600, 'City rivals meet on the ice.'),
  ('00000000-0000-4000-8000-000000000003', 'Swan Lake', 'theatre', 'Astana Opera', '2027-03-05', 12000, 1200, 1200, 'Classical ballet in two acts.'),
  ('00000000-0000-4000-8000-000000000004', 'Tech Conference 2027', 'conference', 'Expo Congress Center', '2027-04-15', 25000, 800, 230, 'Talks on web development and cloud.'),
  ('00000000-0000-4000-8000-000000000005', 'Nauryz Festival', 'festival', 'Central Park', '2027-03-21', 0, 5000, 0, 'Free spring celebration with food and music.'),
  ('00000000-0000-4000-8000-000000000006', 'Rock Night', 'concert', 'Barys Arena', '2027-05-08', 15000, 9000, 3100, 'Local rock bands.'),
  ('00000000-0000-4000-8000-000000000007', 'Football Cup Final', 'sport', 'Astana Arena', '2027-06-19', 5000, 30000, 12500, 'The final match of the season.'),
  ('00000000-0000-4000-8000-000000000008', 'Comedy Play Weekend', 'theatre', 'Drama Theatre', '2027-02-27', 4500, 600, 145, 'A light comedy for the whole family.'),
  ('00000000-0000-4000-8000-000000000009', 'Startup Forum', 'conference', 'Hub Hall', '2027-02-04', 10000, 300, 88, 'Pitches and networking.'),
  ('00000000-0000-4000-8000-000000000010', 'Spring Piano Night', 'concert', 'Astana Opera', '2027-04-02', 7000, 500, 40, 'Classical piano program.');

INSERT INTO customers (id, full_name, email) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Amina Tazhibayeva', 'amina@example.com'),
  ('10000000-0000-4000-8000-000000000002', 'Dias Serikov', 'dias@example.com'),
  ('10000000-0000-4000-8000-000000000003', 'Aliya Nurlanova', 'aliya@example.com'),
  ('10000000-0000-4000-8000-000000000004', 'Timur Akhmetov', 'timur@example.com'),
  ('10000000-0000-4000-8000-000000000005', 'Dana Omarova', 'dana@example.com'),
  ('10000000-0000-4000-8000-000000000006', 'Arman Kassymov', 'arman@example.com');

INSERT INTO tickets (event_id, customer_id, quantity, buyer_type, total_price) VALUES
  ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 2, 'student', 12600),
  ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 1, 'regular', 8400),
  ('00000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003', 4, 'regular', 14700),
  ('00000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004', 2, 'senior', 17640),
  ('00000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 1, 'student', 21000),
  ('00000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005', 3, 'regular', 47250),
  ('00000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000006', 2, 'regular', 10500);
