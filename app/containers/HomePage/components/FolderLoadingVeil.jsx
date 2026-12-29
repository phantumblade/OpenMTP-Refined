import React, { useEffect, useState } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import classNames from 'classnames';
import M3LoadingIndicator from '../../../components/m3/M3LoadingIndicator';
import { styles, VEIL_EXIT_MS } from '../styles/FolderLoadingVeil';

const useStyles = makeStyles(styles);

// A phone folder that was just opened: the files of the previous one stay
// behind, blurred, under the morphing shape, until the first files arrive.
export default function FolderLoadingVeil({ active, label }) {
  const styles_ = useStyles();
  // the shape keeps turning while the veil clears
  const [isDrawn, setIsDrawn] = useState(active);

  useEffect(() => {
    if (active) {
      setIsDrawn(true);

      return undefined;
    }

    const timer = setTimeout(() => setIsDrawn(false), VEIL_EXIT_MS);

    return () => clearTimeout(timer);
  }, [active]);

  return (
    <div
      className={classNames(styles_.root, { [styles_.shown]: active })}
      aria-hidden={!active}
      data-folder-loading={active}
    >
      <div className={styles_.shape}>
        {(active || isDrawn) && (
          <M3LoadingIndicator size={72} aria-label={label} />
        )}
      </div>
    </div>
  );
}
