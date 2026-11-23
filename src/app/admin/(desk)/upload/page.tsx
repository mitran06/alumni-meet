import { Uploader } from "@/components/admin/Uploader";

export default function UploadPage() {
  return (
    <div className="narrow">
      <h1 className="page__title">Upload the guest list</h1>
      <p className="page__lede">
        In Google Forms, open Responses, then the Sheets link, then File › Download › CSV. Uploading replaces the list, but anyone
        already marked entered and every walk-in registration is kept.
      </p>
      <Uploader />
    </div>
  );
}
