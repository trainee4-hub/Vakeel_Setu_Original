import { useNavigate, useParams } from "react-router-dom";

import AdvocateProfile from "../components/AdvocateProfile/AdvocateProfile";

function AdvocateProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  return (
    <div className="bg-slate-50 font-sans text-slate-600 antialiased">
      <main className="pb-4 lg:pb-0">
        <AdvocateProfile
          advocateId={id}
          onBack={() => navigate("/find-lawyer")}
          onConsultationBooked={(consultationId, type) => {
            if (type === "message") {
              navigate(`/messages`);
            } else {
              navigate("/bookings");
            }
          }}
        />
      </main>
    </div>
  );
}

export default AdvocateProfilePage;
