import {
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";

import ProtectedRoute from "@app/routes/ProtectedRoute";
import AdvocateProfileGuard from "./AdvocateProfileGuard";
import AdvocateLayout from "../layouts/AdvocateLayout";
import ErrorBoundary from "@shared/components/feedback/ErrorBoundary";

import {
  AdvocateDashboard,
  AdvocateCompleteProfile,
  AdvocatePricing,
  AdvocateBookings,
  AdvocateMessages,
  AdvocateTeam,
  AdvocateTeamMemberProfile,
  AdvocateMyProfile,
  AdvocateEditProfile,
  AdvocateAccountSettings,
  AdvocateEarnings,
} from "../index";
import {
  MyHelpRequestsPage,
  MyHelpRequestDetailPage,
  AdvocateNewHelpRequestPage,
} from "../../helpRequests";
import LegalHubRoutes from "../../legalHub/routes/LegalHubRoutes";

const ADVOCATE_ROLES = [
  "advocate",
  "lawyer",
];

/* =========================================================
   COMPLETE ADVOCATE GUARD
========================================================= */

const CompleteAdvocateRoute = () => {
  return (
    <AdvocateProfileGuard require="complete">
      <ErrorBoundary fallbackUrl="/advocate/dashboard" fallbackLabel="Return to Dashboard">
        <Outlet />
      </ErrorBoundary>
    </AdvocateProfileGuard>
  );
};

/* =========================================================
   ADVOCATE ROUTES
========================================================= */

export default function AdvocateRoutes() {
  return (
    <ProtectedRoute
      allowedRoles={ADVOCATE_ROLES}
      fallbackPath="/dashboard"
    >
      <Routes>
        {/* =================================================
            /advocate
        ================================================= */}

        <Route
          index
          element={
            <Navigate
              to="/advocate/dashboard"
              replace
            />
          }
        />

        {/* =================================================
            PROFILE COMPLETION
        ================================================= */}

        <Route
          path="complete-profile"
          element={
            <AdvocateProfileGuard require="incomplete">
              <AdvocateCompleteProfile />
            </AdvocateProfileGuard>
          }
        />

        {/* =================================================
            COMPLETE ADVOCATE WORKSPACE
        ================================================= */}

        <Route element={<CompleteAdvocateRoute />}>
          <Route element={<AdvocateLayout />}>
            {/* DASHBOARD */}

            <Route
              path="dashboard"
              element={<AdvocateDashboard />}
            />

            {/* BOOKINGS */}

            <Route
              path="bookings"
              element={<AdvocateBookings />}
            />

            {/* EARNINGS & WITHDRAWALS */}

            <Route
              path="earnings"
              element={<AdvocateEarnings />}
            />

            {/* MESSAGES */}

            <Route
              path="messages"
              element={<AdvocateMessages />}
            />

            {/* TEAM */}

            <Route
              path="team"
              element={<AdvocateTeam />}
            />

            <Route
              path="team/:id"
              element={<AdvocateTeamMemberProfile />}
            />

            <Route
              path="network"
              element={
                <Navigate
                  to="/advocate/team"
                  replace
                />
              }
            />

            {/* PRICING */}

            <Route
              path="pricing"
              element={<AdvocatePricing />}
            />

            {/* MY PROFILE */}

            <Route
              path="profile"
              element={<AdvocateMyProfile />}
            />

            {/* EDIT PROFILE */}

            <Route
              path="profile/edit"
              element={<AdvocateEditProfile />}
            />

            {/* OFFICE REDIRECT */}

            <Route
              path="office"
              element={
                <Navigate
                  to="/advocate/profile/edit"
                  replace
                />
              }
            />

            <Route
              path="my-office"
              element={
                <Navigate
                  to="/advocate/profile/edit"
                  replace
                />
              }
            />

            {/* ACCOUNT SETTINGS */}

            <Route
              path="account-settings"
              element={<AdvocateAccountSettings />}
            />

            {/* HELP REQUESTS */}

            <Route
              path="help-requests"
              element={
                <MyHelpRequestsPage
                  basePath="/advocate/help-requests"
                  embedded
                />
              }
            />

            <Route
              path="help-requests/new"
              element={<AdvocateNewHelpRequestPage />}
            />

            <Route
              path="help-requests/:referenceId"
              element={
                <MyHelpRequestDetailPage
                  basePath="/advocate/help-requests"
                  embedded
                />
              }
            />

            {/* LEGAL HUB */}

            <Route
              path="legal-hub/*"
              element={<LegalHubRoutes />}
            />
          </Route>
        </Route>

        {/* =================================================
            UNKNOWN ADVOCATE ROUTES
        ================================================= */}

        <Route
          path="*"
          element={
            <Navigate
              to="/advocate/dashboard"
              replace
            />
          }
        />
      </Routes>
    </ProtectedRoute>
  );
}