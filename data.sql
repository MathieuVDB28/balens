--
--

\restrict JeVFbPAZusgnuxVX15LBzM2cvRjiaC5eFT9bUfJY4lGGDnSoTiEXOjI4yJaM7cI

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.10 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: accounts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.accounts (id, "userId", type, provider, "providerAccountId", refresh_token, access_token, expires_at, token_type, scope, id_token, session_state) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, name, email, "emailVerified", image, password_hash, created_at) FROM stdin;
493c1665-65a2-45d0-97d4-8104178693ad	Mathieu VDB	mathieu.vandenbussche08@gmail.com	\N	\N	$2b$12$IFhtm7dhEHubR2erOVnfwem2FcbZvhdhlYlf5lHsniPjLGkEpiv6O	2026-04-09 20:10:48.72197+00
c1e99c61-45f5-4f2f-ab96-ac25690d2392	Manon	vervoortmanon@gmail.com	\N	\N	$2b$12$kmKbO6DX25uPDj/W84uSDejcvDedY1AMoZwDvH7XCsUWyaziZscFK	2026-04-18 12:42:54.54371+00
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.categories (id, user_id, name, icon, color, type, is_system, created_at) FROM stdin;
2d30c2f1-5208-4a5e-984a-9cb6645edf0f	\N	Salary	💼	#10B981	income	t	2026-04-09 20:10:40.606477+00
16b6666b-c4e2-468a-bcec-69da4341ac5b	\N	Freelance	🖥️	#10B981	income	t	2026-04-09 20:10:40.606477+00
d76b64ab-a8f7-4cd0-aad4-a3a5995dda67	\N	Investments	📈	#3B82F6	income	t	2026-04-09 20:10:40.606477+00
cc3233d3-4af0-4458-8789-6c7ee675c41c	\N	Rental income	🏠	#10B981	income	t	2026-04-09 20:10:40.606477+00
5493476c-2579-44e7-8bfa-c4686834bc90	\N	Gifts	🎁	#F59E0B	income	t	2026-04-09 20:10:40.606477+00
7f798741-d76f-4742-85c8-deaa590251c9	\N	Other income	➕	#6B7280	income	t	2026-04-09 20:10:40.606477+00
268bcc0d-c523-4dad-b368-d078dd6b80da	\N	Housing	🏠	#F43F5E	expense	t	2026-04-09 20:10:40.606477+00
b8563460-305f-4ebe-add8-a0e15e41e7c5	\N	Food & dining	🍽️	#F59E0B	expense	t	2026-04-09 20:10:40.606477+00
219a6e0e-1a03-400c-95ea-225ae6206939	\N	Transport	🚗	#3B82F6	expense	t	2026-04-09 20:10:40.606477+00
6378076b-bdb2-4636-945d-461bf6184656	\N	Shopping	🛍️	#EC4899	expense	t	2026-04-09 20:10:40.606477+00
28cac67e-325c-475e-8df7-08ddc852bce8	\N	Entertainment	🎬	#8B5CF6	expense	t	2026-04-09 20:10:40.606477+00
766722b9-a962-497e-8905-ae19e373d4d2	\N	Health	🏥	#10B981	expense	t	2026-04-09 20:10:40.606477+00
2aa13f5c-d13c-45bc-ac88-081d1e5eedda	\N	Education	📚	#F59E0B	expense	t	2026-04-09 20:10:40.606477+00
f4e8f6c7-8e24-4beb-aea4-f24244d439b2	\N	Travel	✈️	#06B6D4	expense	t	2026-04-09 20:10:40.606477+00
36900dd5-eae7-491e-8778-0b013d82f5c5	\N	Subscriptions	📱	#7C3AED	expense	t	2026-04-09 20:10:40.606477+00
f7784855-cc65-4905-9d93-91fce3f3623f	\N	Insurance	🛡️	#64748B	expense	t	2026-04-09 20:10:40.606477+00
b5a32377-3997-49b5-8cd6-ba908a25cc42	\N	Savings	🏦	#10B981	expense	t	2026-04-09 20:10:40.606477+00
2fdf8da6-f0ce-4cb7-9e32-970f6300c754	\N	Other	📋	#6B7280	expense	t	2026-04-09 20:10:40.606477+00
\.


--
-- Data for Name: households; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.households (id, name, created_by, invite_code, created_at) FROM stdin;
c313a413-2b11-4e35-9009-34d3333b1d97	Bébé et Bébé	493c1665-65a2-45d0-97d4-8104178693ad	EMESNM	2026-04-09 20:49:50.7263+00
\.


--
-- Data for Name: budgets; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.budgets (id, user_id, household_id, category_id, name, amount, currency, period, start_date, color, alert_threshold, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: alerts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.alerts (id, user_id, budget_id, type, message, is_read, created_at) FROM stdin;
\.


--
-- Data for Name: household_members; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.household_members (id, household_id, user_id, role, joined_at, contribution_pct) FROM stdin;
ad46ea6f-483f-4bd5-84b8-2b3aa632805c	c313a413-2b11-4e35-9009-34d3333b1d97	c1e99c61-45f5-4f2f-ab96-ac25690d2392	member	2026-04-18 12:43:22.74889+00	42.00
1ad18da1-5c72-4d3d-bd79-7758ee2508c0	c313a413-2b11-4e35-9009-34d3333b1d97	493c1665-65a2-45d0-97d4-8104178693ad	owner	2026-04-09 20:49:50.937216+00	58.00
\.


--
-- Data for Name: investments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.investments (id, user_id, name, ticker, type, quantity, purchase_price, current_price, currency, purchase_date, notes, color, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: profiles; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.profiles (id, currency, locale, onboarding_completed, household_id, updated_at) FROM stdin;
493c1665-65a2-45d0-97d4-8104178693ad	EUR	en	f	c313a413-2b11-4e35-9009-34d3333b1d97	2026-04-09 20:49:50.906879+00
c1e99c61-45f5-4f2f-ab96-ac25690d2392	EUR	en	t	c313a413-2b11-4e35-9009-34d3333b1d97	2026-04-18 12:43:22.824+00
\.


--
-- Data for Name: recurring_transactions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recurring_transactions (id, user_id, category_id, type, amount, currency, description, frequency, start_date, end_date, next_date, is_active, created_at) FROM stdin;
98b23b1f-b9db-4c76-8f79-ee443609569b	493c1665-65a2-45d0-97d4-8104178693ad	2d30c2f1-5208-4a5e-984a-9cb6645edf0f	income	2250.00	EUR	Salaire	monthly	2026-04-01	\N	2026-04-01	t	2026-04-29 19:29:12.018264+00
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sessions (id, "sessionToken", "userId", expires) FROM stdin;
\.


--
-- Data for Name: transactions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.transactions (id, user_id, household_id, category_id, type, amount, currency, description, date, is_recurring, recurring_id, notes, tags, created_at, updated_at) FROM stdin;
6e724a7c-96df-43de-8189-7dc588b9575a	493c1665-65a2-45d0-97d4-8104178693ad	c313a413-2b11-4e35-9009-34d3333b1d97	268bcc0d-c523-4dad-b368-d078dd6b80da	expense	770.00	EUR	Loyer	2026-04-06	f	\N	\N	{}	2026-04-29 19:28:18.490047+00	2026-04-29 19:28:18.490047+00
d47e06a4-cf78-4cde-9e5b-6eb3cec11687	493c1665-65a2-45d0-97d4-8104178693ad	\N	2d30c2f1-5208-4a5e-984a-9cb6645edf0f	income	2250.00	EUR	Salaire	2026-04-01	t	\N		{}	2026-04-29 19:29:11.934649+00	2026-04-29 19:29:11.934649+00
\.


--
-- Data for Name: transaction_splits; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.transaction_splits (id, transaction_id, household_id, payer_id, debtor_id, amount, is_settled, settled_at, created_at) FROM stdin;
ea27bb96-f6d2-4d90-9529-84ba194122dc	6e724a7c-96df-43de-8189-7dc588b9575a	c313a413-2b11-4e35-9009-34d3333b1d97	493c1665-65a2-45d0-97d4-8104178693ad	c1e99c61-45f5-4f2f-ab96-ac25690d2392	323.40	f	\N	2026-04-29 19:28:18.806149+00
\.


--
-- Data for Name: trips; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trips (id, name, description, emoji, start_date, end_date, created_by, invite_code, currency, status, created_at) FROM stdin;
4f21f7b5-7b5f-4bb0-a8e3-b50ece1c27fd	Rome 2026	\N	✈️	2026-04-11	2026-04-16	493c1665-65a2-45d0-97d4-8104178693ad	833701	EUR	active	2026-04-29 20:44:57.032482+00
\.


--
-- Data for Name: trip_members; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trip_members (id, trip_id, user_id, display_name, color, added_by, joined_at) FROM stdin;
3930d60e-74cd-4392-935e-ea10263a6c72	4f21f7b5-7b5f-4bb0-a8e3-b50ece1c27fd	493c1665-65a2-45d0-97d4-8104178693ad	Mathieu VDB	#7C3AED	493c1665-65a2-45d0-97d4-8104178693ad	2026-04-29 20:44:57.111539+00
c55a9b3e-6592-41d8-9b6e-9ad40c3581b3	4f21f7b5-7b5f-4bb0-a8e3-b50ece1c27fd	c1e99c61-45f5-4f2f-ab96-ac25690d2392	Manon	#2563EB	c1e99c61-45f5-4f2f-ab96-ac25690d2392	2026-04-29 20:48:58.568515+00
\.


--
-- Data for Name: trip_expenses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trip_expenses (id, trip_id, paid_by, description, amount, currency, category, date, notes, created_by, created_at) FROM stdin;
\.


--
-- Data for Name: trip_settlements; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trip_settlements (id, trip_id, from_member, to_member, amount, date, note, created_by, created_at) FROM stdin;
\.


--
-- Data for Name: trip_splits; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trip_splits (id, expense_id, trip_id, member_id, amount) FROM stdin;
\.


--
-- Data for Name: verification_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.verification_tokens (identifier, token, expires) FROM stdin;
\.


--
-- Data for Name: secrets; Type: TABLE DATA; Schema: vault; Owner: -
--

COPY vault.secrets (id, name, description, secret, key_id, nonce, created_at, updated_at) FROM stdin;
\.


--
-- PostgreSQL database dump complete
--

\unrestrict JeVFbPAZusgnuxVX15LBzM2cvRjiaC5eFT9bUfJY4lGGDnSoTiEXOjI4yJaM7cI

