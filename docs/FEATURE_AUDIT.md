# Feature audit

This audit reflects the vehicle-first customer flow introduced in July 2026.

## Navigation

- The global header contains a persistent **Home** link on desktop and mobile.
- Home, Inventory, Services, About, Account, Favorites, and Compare routes remain reachable from global navigation.
- The footer also includes Home and the four vehicle actions.
- The Next.js development indicator is disabled, removing the red development control that appeared in the bottom-left corner.

## Public browsing

- Home, Services, About, Inventory, and individual vehicle detail pages are public.
- Inventory list and detail API reads use public-read permissions.
- Opening a vehicle page does not make an authentication request.
- Authentication is checked only after the user selects a car action.

## Customer authentication

- Regular customers create accounts through the website registration form.
- Registration accepts only customer profile fields; staff and superuser flags are not accepted.
- Sign-in, refresh, profile, verification, password reset, and sign-out continue to use cookie-based authentication with CSRF protection.
- After a gated action redirects to sign-in, a successful login returns the customer to the same vehicle and reopens the selected action.

## Vehicle actions

Every request is tied to one selected vehicle. The only available actions are:

1. Test Drive
2. Rental
3. Buy
4. Trade-In

- Exactly one action form is displayed at a time.
- Test Drive requires an available vehicle, date, time, and location.
- Rental requires an available rentable vehicle, valid date range, and pickup/drop-off locations. The server calculates the estimate.
- Buy requires an available vehicle for sale and supports cash/bank transfer or a monthly payment plan. The server uses the selected vehicle price and calculates any payment estimate.
- Trade-In requires the desired inventory vehicle plus details about the customer's current car.
- Anonymous action submissions return HTTP 401.
- The old generic appointment, standalone financing, and maintenance endpoints return HTTP 404.

## Admin panel

- Vehicle inventory, the four request queues, reviews, favorites, and transactions remain available to staff.
- Obsolete service and authentication-token administration models are not installed or registered.
- The admin user add form is disabled.
- Administrator accounts are created only through `npm run admin:create`, `python manage.py createsuperuser`, or the equivalent backend deployment command.
- Existing users cannot be promoted to staff or superuser through the public website.

## Validation performed

- Django system check passed.
- Migration consistency check reported no model changes.
- All 31 backend regression tests passed using a temporary isolated test database.
- Frontend TypeScript check passed.
- Frontend ESLint check passed with zero warnings.
- Next.js production build completed successfully.
