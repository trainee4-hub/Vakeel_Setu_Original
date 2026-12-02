import { useNavigate } from "react-router-dom";

import FindLawyer from "../components/FindLawyer/FindLawyer";

const FindLawyerPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-600 antialiased">
      <main className="pb-20 min-h-screen">
        <FindLawyer
          onViewAdvocate={(id, options = {}) => {
            navigate(`/find-lawyer/${id}`, {
              state: options,
            });
          }}
        />
      </main>
    </div>
  );
};

export default FindLawyerPage;