import { basicForm } from "@/lib/server/basic-form";

export const metadata = {
  title: "All questions on one page",
  robots: { index: false, follow: true },
};
export const dynamic = "force-dynamic";
export default function BasicEnquiry() {
  return (
    <section className="scene paper" data-has-still="false">
      <div className="wrap">
        <h1>All questions on one page.</h1>
        <div className="basic-enquiry">
          <p className="lead">
            The same form as before, without steps. It works without JavaScript
            too.
          </p>
          <div dangerouslySetInnerHTML={{ __html: basicForm() }} />
        </div>
      </div>
    </section>
  );
}
