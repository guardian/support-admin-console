import { InfoOutlined } from '@mui/icons-material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';
import { styled } from '@mui/material/styles';
import React from 'react';
import {
  BannerDesign,
  BannerDesignHeaderImage,
  BannerDesignVisual,
  FontSize,
  isNewsletterBannerDesign,
} from '../../../models/bannerDesign';
import { stringToHexColour } from '../../../utils/bannerDesigns';
import { BannerDesignUsage } from './BannerDesignUsage';
import { BannerVisualEditor } from './BannerVisualEditor';
import { HeaderImageEditor } from './HeaderImageEditor';
import { HeadlineSizeEditor } from './HeadlineSizeEditor';
import NewsletterBannerPreview from './NewsletterBannerPreview';
import PaletteSelector, { SelectedPalette } from './PaletteSelector';
import { colourThemes, type ThemeColours } from './utils/colourThemes';
import { applyNewsletterBannerTheme, createDefaultBannerDesign } from './utils/defaults';

type Props = {
  design: BannerDesign;
  setValidationStatus: (scope: string, isValid: boolean) => void;
  isDisabled: boolean;
  onChange: (design: BannerDesign) => void;
};

export const applyChoiceCardPalette = (
  visual: BannerDesignVisual | undefined,
  colours: ThemeColours['choiceCards'],
): BannerDesignVisual | undefined => {
  if (visual?.kind !== 'ChoiceCards') {
    return visual;
  }

  return {
    ...visual,
    buttonColour: stringToHexColour(colours.buttonColour),
    buttonOpacity: colours.buttonOpacity,
    buttonTextColour: stringToHexColour(colours.buttonTextColour),
    buttonBorderColour: stringToHexColour(colours.buttonBorderColour),
    buttonSelectColour: stringToHexColour(colours.buttonSelectColour),
    buttonSelectOpacity: colours.buttonSelectOpacity,
    buttonSelectTextColour: stringToHexColour(colours.buttonSelectTextColour),
    buttonSelectBorderColour: stringToHexColour(colours.buttonSelectBorderColour),
    buttonSelectMarkerColour: stringToHexColour(colours.buttonSelectMarkerColour),
    pillTextColour: stringToHexColour(colours.pillTextColour),
    pillBackgroundColour: stringToHexColour(colours.pillBackgroundColour),
  };
};

const Container = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  width: '100%',
  background: theme.palette.background.paper,
  '& > * + *': {
    marginTop: theme.spacing(1),
  },
}));

const StyledAccordion = styled(Accordion)(({ theme }) => ({
  border: `1px solid ${theme.palette.grey[700]}`,
  borderRadius: 4,
  boxShadow: 'none',
}));

const SectionHeader = styled(AccordionSummary)(({ theme }) => ({
  fontSize: 18,
  fontWeight: 500,
  color: theme.palette.grey[700],
}));

const Info = styled('div')(({ theme }) => ({
  display: 'flex',
  marginBottom: theme.spacing(1),
  alignItems: 'center',
  '& > * + *': {
    marginLeft: theme.spacing(1),
  },
}));

const BannerDesignForm: React.FC<Props> = ({
  design,
  setValidationStatus,
  isDisabled,
  onChange,
}: Props) => {
  const isNewsletter = isNewsletterBannerDesign(design);
  const visualKind = design.visual?.kind === 'ChoiceCards' ? 'ChoiceCards' : 'Image';

  React.useEffect(() => {
    if (isNewsletter) {
      setValidationStatus('visual.image', true);
      setValidationStatus('BannerHeaderImage', true);
      setValidationStatus('colourTheme', true);
    } else if (
      colourThemes.styles.some(
        (style) =>
          style.id === design.style &&
          style.themes.some(
            (theme) => theme.id === design.colourTheme && theme.kind === visualKind,
          ),
      )
    ) {
      setValidationStatus('colourTheme', true);
    }
  }, [
    design.name,
    design.style,
    design.colourTheme,
    isNewsletter,
    visualKind,
    setValidationStatus,
  ]);

  const onValidationChange = (fieldName: string, isValid: boolean): void => {
    setValidationStatus(fieldName, isValid);
  };

  const onVisualChange = (visual?: BannerDesignVisual): void => {
    if (isNewsletter) {
      const defaults = createDefaultBannerDesign(design.name);
      setValidationStatus('colourTheme', false);
      onChange({
        ...design,
        visual,
        headerImage: undefined,
        fonts: defaults.fonts,
        style: undefined,
        colourTheme: undefined,
        colours: defaults.colours,
      });
      return;
    }
    onChange({
      ...design,
      visual,
    });
  };

  const onNewsletterSelected = (): void => {
    setValidationStatus('visual.image', true);
    setValidationStatus('BannerHeaderImage', true);
    onChange(applyNewsletterBannerTheme(design));
  };

  const onHeaderImageChange = (headerImage?: BannerDesignHeaderImage): void => {
    onChange({
      ...design,
      headerImage,
    });
  };

  const onHeadlineSizeChange = (headerSize: FontSize): void => {
    onChange({
      ...design,
      fonts: {
        heading: {
          size: headerSize,
        },
      },
    });
  };

  const applySelectedPalette = (selectedPalette: SelectedPalette): void => {
    if (!selectedPalette.styleId || !selectedPalette.themeId || !selectedPalette.colours) {
      setValidationStatus('colourTheme', false);
      return;
    }

    const updated: BannerDesign = {
      ...design,
      style: selectedPalette.styleId,
      colourTheme: selectedPalette.themeId,
      colours: {
        ...design.colours,
        basic: {
          background: stringToHexColour(selectedPalette.colours.background),
          bodyText: stringToHexColour(selectedPalette.colours.bodyText),
          headerText: stringToHexColour(selectedPalette.colours.heading),
          articleCountText: stringToHexColour(
            selectedPalette.colours.articleCountText || selectedPalette.colours.bodyText,
          ),
          logo: stringToHexColour(selectedPalette.colours.logo),
        },
        highlightedText: {
          text: stringToHexColour(selectedPalette.colours.highlightText),
          highlight: stringToHexColour(selectedPalette.colours.highlightBackground),
        },
        primaryCta: {
          default: {
            text: stringToHexColour(selectedPalette.colours.primaryCta.text),
            background: stringToHexColour(selectedPalette.colours.primaryCta.background),
            border: selectedPalette.colours.primaryCta.border
              ? stringToHexColour(selectedPalette.colours.primaryCta.border)
              : undefined,
          },
        },
        secondaryCta: {
          default: {
            text: stringToHexColour(selectedPalette.colours.secondaryCta.text),
            background: stringToHexColour(selectedPalette.colours.secondaryCta.background),
            border: selectedPalette.colours.secondaryCta.border
              ? stringToHexColour(selectedPalette.colours.secondaryCta.border)
              : undefined,
          },
        },
        closeButton: {
          default: {
            text: stringToHexColour(selectedPalette.colours.closeButton.text || '#000000'),
            background: stringToHexColour(
              selectedPalette.colours.closeButton.background || selectedPalette.colours.background,
            ),
            border: selectedPalette.colours.closeButton.border
              ? stringToHexColour(selectedPalette.colours.closeButton.border)
              : stringToHexColour('#000000'),
          },
        },
        ticker: {
          filledProgress: stringToHexColour(selectedPalette.colours.ticker.filledProgress),
          progressBarBackground: stringToHexColour(
            selectedPalette.colours.ticker.progressBarBackground,
          ),
          headlineColour: stringToHexColour(selectedPalette.colours.ticker.headlineColour),
          totalColour: stringToHexColour(selectedPalette.colours.ticker.totalColour),
          goalColour: stringToHexColour(selectedPalette.colours.ticker.goalColour),
        },
      },
    };

    updated.visual = applyChoiceCardPalette(updated.visual, selectedPalette.colours.choiceCards);

    setValidationStatus('colourTheme', true);
    onChange(updated);
  };

  return (
    <Container>
      <Info>
        <InfoOutlined />
        <span>
          Create accessible designs that always meet WCAG Grading of AAA or AA. Check for colour
          contrast at <a href="https://www.whocanuse.com/">whocanuse.com</a>
        </span>
      </Info>
      <StyledAccordion>
        <SectionHeader expandIcon={<ExpandMoreIcon />}>Usage</SectionHeader>
        <AccordionDetails>
          <BannerDesignUsage designName={design.name} />
        </AccordionDetails>
      </StyledAccordion>

      <StyledAccordion>
        <SectionHeader expandIcon={<ExpandMoreIcon />}>Banner Theme</SectionHeader>
        <AccordionDetails>
          <>
            <BannerVisualEditor
              visual={design.visual}
              isDisabled={isDisabled}
              onValidationChange={onValidationChange}
              onChange={onVisualChange}
              onNewsletterSelected={onNewsletterSelected}
            />
            {isNewsletter ? (
              <NewsletterBannerPreview design={design} />
            ) : (
              <PaletteSelector
                key={`${design.style}-${design.colourTheme}-${design.visual?.kind}`}
                onChange={applySelectedPalette}
                initialStyleId={design.style}
                initialThemeId={design.colourTheme}
                visualKind={visualKind}
                isDisabled={isDisabled}
              />
            )}
          </>
        </AccordionDetails>
      </StyledAccordion>

      {!isNewsletter && (
        <>
          <StyledAccordion>
            <SectionHeader expandIcon={<ExpandMoreIcon />}>Header image</SectionHeader>
            <AccordionDetails>
              <HeaderImageEditor
                headerImage={design.headerImage}
                isDisabled={isDisabled}
                onValidationChange={onValidationChange}
                onChange={onHeaderImageChange}
              />
            </AccordionDetails>
          </StyledAccordion>

          <StyledAccordion>
            <SectionHeader expandIcon={<ExpandMoreIcon />}>Headline Size</SectionHeader>
            <AccordionDetails>
              <HeadlineSizeEditor
                headerSize={design.fonts?.heading?.size}
                isDisabled={isDisabled}
                onChange={onHeadlineSizeChange}
              />
            </AccordionDetails>
          </StyledAccordion>
        </>
      )}
    </Container>
  );
};

export default BannerDesignForm;
