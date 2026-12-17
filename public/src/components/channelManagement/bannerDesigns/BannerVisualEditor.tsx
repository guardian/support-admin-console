import { MenuItem, Select, SelectChangeEvent } from '@mui/material';
import React from 'react';
import { BannerDesignVisual } from '../../../models/bannerDesign';
import { ImageEditor } from './ImageEditor';
import { defaultBannerChoiceCardsDesign, defaultBannerImage } from './utils/defaults';

interface Props {
  visual?: BannerDesignVisual;
  isNewsletter: boolean;
  isDisabled: boolean;
  onValidationChange: (fieldName: string, isValid: boolean) => void;
  onChange: (visual: BannerDesignVisual | undefined) => void;
  onNewsletterSelected: () => void;
}

type VisualType = 'Image' | 'ChoiceCards' | 'None' | 'Newsletter';

export const BannerVisualEditor: React.FC<Props> = ({
  visual,
  isNewsletter,
  isDisabled,
  onValidationChange,
  onChange,
  onNewsletterSelected,
}: Props) => {
  const onVisualTypeChange = (event: SelectChangeEvent<VisualType>) => {
    const value = event.target.value;
    if (value === 'Newsletter') {
      onNewsletterSelected();
    } else if (value === 'Image') {
      onChange(defaultBannerImage);
    } else if (value === 'ChoiceCards') {
      onChange(defaultBannerChoiceCardsDesign);
    } else {
      onChange(undefined);
    }
  };

  return (
    <div>
      <Select
        value={isNewsletter ? 'Newsletter' : (visual?.kind ?? 'None')}
        onChange={onVisualTypeChange}
        disabled={isDisabled}
        name="visual-type-select"
      >
        <MenuItem value="Image" key="Image">
          Main Image
        </MenuItem>
        <MenuItem value="ChoiceCards" key="ChoiceCards">
          Amounts Choice Cards
        </MenuItem>
        <MenuItem value="Newsletter" key="Newsletter">
          Newsletter
        </MenuItem>
        <MenuItem value="None" key="None">
          None
        </MenuItem>
      </Select>
      <div>
        {visual?.kind === 'Image' && (
          <ImageEditor
            image={visual}
            isDisabled={isDisabled}
            onValidationChange={(isValid) => onValidationChange('visual.image', isValid)}
            onChange={onChange}
          />
        )}
      </div>
    </div>
  );
};
