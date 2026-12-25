/** Who does what: signals are thin, money is thick, and they never mix. */
export function RolesDiagram() {
  return (
    <figure className="roles-diagram">
      <div aria-hidden="true">
        <i className="roles-wires" />
        <i className="roles-money" />
        <span className="role role-system">Your system</span>
        <span className="role role-volumerail">VolumeRail</span>
        <span className="role role-customer">Your customer</span>
        <span className="role role-apart">Never held here</span>
        <span className="role role-processor">
          <small>Executes payments. Holds merchant funds.</small>
          Licensed processor
        </span>
        <span className="role role-bank">Your bank account</span>
      </div>
      <figcaption className="sr-only">
        Signals run between your system, VolumeRail and the licensed processor.
        Money runs from your customer to the licensed processor, and from the
        processor to your bank account. It never passes through VolumeRail.
      </figcaption>
    </figure>
  );
}
