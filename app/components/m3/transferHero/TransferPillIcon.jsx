import React, { PureComponent } from 'react';
import { ShapeView, Ticker, WavyRing } from './engine';

// The transfer pill's icon: the dialog's living shape in small, with its
// wavy ring, in the pill's own colour. It is where the big shape lands when
// the dialog shrinks into the pill.

export const PILL_ICON_SIZE = 44;

const shapeFor = ({ phase, stalled }) => {
  if (phase === 'completed') {
    return 'SoftBurst';
  }

  if (phase === 'failed') {
    return 'Burst';
  }

  if (phase === 'cancelled') {
    return 'Cookie4Sided';
  }

  if (phase === 'conflict' || stalled) {
    return 'Cookie12Sided';
  }

  return 'Cookie9Sided';
};

export default class TransferPillIcon extends PureComponent {
  constructor(props) {
    super(props);

    this.rootRef = React.createRef();
  }

  componentDidMount() {
    const ticker = new Ticker();

    this.ticker = ticker;
    this.ring = new WavyRing(ticker, {
      size: PILL_ICON_SIZE,
      radius: 18,
      stroke: 3,
      waves: 8,
      amplitude: 1.2,
      arc: 'currentColor',
      track: 'currentColor',
      trackOpacity: 0.22,
    });
    this.shape = new ShapeView(ticker, {
      size: 24,
      shape: shapeFor(this.props),
      fill: 'currentColor',
    });
    this.rootRef.current.append(this.ring.svg, this.shape.svg);
    this.sync(true);
  }

  componentDidUpdate() {
    this.sync(false);
  }

  componentWillUnmount() {
    this.ticker.stop();
  }

  sync(instant) {
    const { phase, fraction = 0, stalled, towardLeft } = this.props;
    const running = phase === 'transferring' && !stalled;
    const indeterminate = phase === 'checking' || phase === 'preparing';

    this.ring.indeterminate = indeterminate;
    this.ring.set(phase === 'completed' ? 1 : fraction, { instant });
    this.ring.flatten(!running && !indeterminate);
    this.shape.setLoading(indeterminate);

    if (!indeterminate) {
      this.shape.setShape(shapeFor(this.props));
    }

    // it turns the way the files go, like the dialog's
    this.shape.spin = running ? (towardLeft ? -60 : 60) : 0;
  }

  render() {
    const { className } = this.props;

    return (
      <span
        ref={this.rootRef}
        className={className}
        data-transfer-pill-icon
        aria-hidden="true"
        style={{
          position: 'relative',
          display: 'inline-block',
          flexShrink: 0,
          width: PILL_ICON_SIZE,
          height: PILL_ICON_SIZE,
        }}
      />
    );
  }
}
