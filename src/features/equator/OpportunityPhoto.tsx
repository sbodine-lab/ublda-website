import { photoFiles, type Opportunity } from "./opportunityList";

/** A listing's photo. `sizes` is how wide the whole photo is drawn, with any
    part its frame crops off (see `beyondFrame`). */
export function OpportunityPhoto({ photo, sizes, alt = "", lazy }: { photo: NonNullable<Opportunity["photo"]>; sizes: string; alt?: string; lazy?: boolean }) {
  return (
    <img
      src={photo.src}
      srcSet={photoFiles(photo).map(([file, width]) => `${file} ${width}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      width={photo.width}
      height={photo.height}
      loading={lazy ? "lazy" : undefined}
      decoding={lazy ? "async" : undefined}
      style={{ objectPosition: photo.focus }}
    />
  );
}
