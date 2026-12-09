const finalFeatures = import.meta.env?.VITE_SHOW_FINAL_FEATURES !== 'false';

export function editorTours({ image = false } = {}) {
  return [
    { id: image ? 'image-editor' : 'canvas-basics', title: 'Canvas basics', steps: [
      { target: '#view-editor #paint-canvas', title: 'Your canvas',
        text: 'Click or drag here to draw pixels. Pick a grid size at the top before you begin.' },
      { target: '#view-editor #toolset', title: 'Drawing tools',
        text: 'Pencil draws, Eraser removes, Fill colours an area, and Picker reuses a colour.' },
      { target: '#view-editor #palette', title: 'Colours',
        text: 'Choose a palette colour, enter a custom colour, or use the screen picker when your browser supports it.' },
      { target: '#view-editor #editor-filmstrip', title: 'Frames',
        text: 'Add or duplicate frames here to build an animation. Select a frame to edit it.' },
      { target: '#view-editor #btn-save', title: 'Save your work',
        text: 'Save a local copy, export a file, or sign in to keep a private cloud project.' },
      { target: '#view-editor #btn-publish', title: 'Publish',
        text: 'Sign in and publish a fixed copy of your artwork to the Gallery when you are ready to share it.' },
    ] },
    { id: image ? 'image-explore' : 'canvas-explore', title: 'Explore more', steps: [
      { target: '#view-editor #grid-size', title: 'Grid size',
        text: 'Choose how many pixels fit across the canvas. Larger grids allow more detail.' },
      { target: '#view-editor #btn-onion', title: 'Onion skin',
        text: 'Show earlier animation frames faintly behind the current one while you draw.' },
      { target: '#view-editor [data-tour="view-menu"]', title: 'View and replay',
        text: 'Open View to toggle grid lines or replay the steps that built your artwork.' },
      ...(!image ? [{ target: '#view-editor #btn-studio', title: 'PixelVerse Studio',
        text: 'Open the full animation workspace to draw, arrange frames, set speed, and export motion.' }] : []),
      { target: '#view-editor [data-tour="community-menu"]', title: 'Community',
        text: finalFeatures
          ? 'Open Community for the Gallery, Town Square conversations, timed Challenges, and live Rooms. In Rooms you can invite people, track contributions, and save shared versions.'
          : 'Open Community to browse the Gallery and your artwork activity.' },
      { target: '#view-editor [data-tour="create-menu"]', title: 'Create options',
        text: image ? 'Start a blank canvas or begin again from a different image.'
          : 'Create from an image to trace a pixel reference, or start a new canvas.' },
      { target: '#view-editor [data-account-open]', title: 'Your account',
        text: finalFeatures
          ? 'Sign in for cloud projects, publishing, collaboration, and challenge entries.'
          : 'Sign in for cloud projects and publishing.' },
    ] },
  ];
}

export const studioTour = { id: 'studio', title: 'PixelVerse Studio', steps: [
  { target: '#view-studio #studio-toolset', title: 'Draw in Studio',
    text: 'Use the familiar Pencil, Eraser, Fill, and Picker tools to edit animation frames.' },
  { target: '#view-studio #studio-canvas', title: 'Frame preview',
    text: 'Draw directly on this frame. The preview shows your animation at full size.' },
  { target: '#view-studio #btn-play', title: 'Play your animation',
    text: 'Play, pause, loop, and step between frames here.' },
  { target: '#view-studio #studio-timeline', title: 'Arrange frames',
    text: 'Select, add, duplicate, delete, or drag frames to change the sequence.' },
  { target: '#view-studio #btn-motion-lab', title: 'Make motion from one drawing',
    text: 'Open Motion Lab from the selected frame. Drag the artwork to record a path, edit poses or pins, preview it, then add the generated frames to Studio.' },
  { target: '#view-studio #fps-options', title: 'Set the speed',
    text: 'FPS controls how quickly your animation plays.' },
  { target: '#view-studio #btn-studio-save', title: 'Save and export',
    text: 'Open Save for project copies and animation export options.' },
] };

export const referenceTours = [
  { id: 'reference-upload', title: 'Create from image', steps: [
    { target: '#ref-drop', title: 'Choose a picture',
      text: 'Drop an image here or click to browse. Convert it to pixel art, then download it or use it as a drawing reference.' },
  ] },
  { id: 'reference-settings', title: 'Make a pixel reference', steps: [
    { target: '#ref-size', title: 'Pick a resolution',
      text: 'Choose the pixel grid size for the reference you want to trace.' },
    { target: '#ref-colors', title: 'Choose colour detail',
      text: 'Limit the palette for a simpler pixel look, or choose No limit to keep more colours.' },
    { target: '#btn-ref-convert', title: 'Convert the picture',
      text: 'Press Convert to preview your picture as pixel art. You can adjust the settings and convert again.' },
    { target: '#btn-ref-use', title: 'Draw from it',
      text: 'Use the converted picture as a reference, then draw your own artwork in the editor.' },
  ] },
  { id: 'reference-export', title: 'Save pixel art', steps: [
    { target: '.ref-export select[aria-label="Pixel art download format"]', title: 'Choose a file format',
      text: 'After converting, choose PNG, WebP, JPEG, BMP, SVG, or PDF. Set the size for image or SVG files.' },
    { target: '.ref-export button', title: 'Download the result',
      text: 'Save the converted pixel art to your device. You can also open it as a reference for drawing.' },
  ] },
];

export const galleryTours = [
  { id: 'gallery', title: 'Gallery', steps: [
    { target: '#gallery-view .gallery-toolbar', title: 'Explore artwork',
      text: 'Browse recent work, Trending, Following, or the artwork you saved for later.' },
    { target: '#gallery-view .gallery-discovery', title: 'Find artwork',
      text: 'Search artwork by title, description, or tag. Open a post to save it to your private Saved art list.' },
    { target: '#gallery-view .gallery-search:not(.gallery-discovery)', title: 'Find artists',
      text: 'Search a display name or username. Artist profiles show public artwork, pixel avatars, featured art, and follower lists.' },
    { target: '#gallery-activity-button:not([hidden])', title: 'Your activity',
      text: finalFeatures
        ? 'See new followers, likes, comments, and your finished challenge results. Open an item or mark it read.'
        : 'See new followers, likes, and comments. Open an item or mark it read.' },
    { target: '#gallery-view .gallery-card', title: 'Open a post',
      text: 'Select an artwork to see its frames, artist, reactions, and comments.' },
    { target: '.gallery-topbar a[href="blank.html"]', title: 'Share your art',
      text: 'Create artwork in the editor, then use Publish to place a fixed copy in the Gallery.' },
    ...(finalFeatures ? [{ target: '.gallery-topbar a[href="challenges.html"]', title: 'Try a challenge',
      text: 'Challenges are timed drawing contests with prompts, voting, or accuracy scoring.' }] : []),
  ] },
  { id: 'gallery-artwork', title: 'Artwork page', steps: [
    { target: '#gallery-view .gallery-art-wrap', title: 'View the artwork',
      text: 'Look at the finished pixel art. Use the frame arrows if the post has an animation.' },
    { target: '#gallery-view .gallery-info .gallery-actions', title: 'React or manage',
      text: 'Like or dislike another artist’s work. If this is your post, manage its visibility here.' },
    { target: '#gallery-view .gallery-comments', title: 'Talk about it',
      text: 'Read comments or sign in to leave your own. You can report inappropriate content.' },
  ] },
];

export const challengeTours = [
  { id: 'challenges', title: 'Challenges', steps: [
    { target: '#challenge-view .challenge-card', title: 'Choose a quest',
      text: 'Open a challenge to see its topic, deadline, canvas rules, and current stage.' },
    { target: '#challenge-view .challenge-create summary, .gallery-topbar [data-account-open]',
      title: 'Host your own',
      text: 'Sign in to set a topic, start and end times, grid size, colours, and entry limit. You can also convert a picture into the pixel-art reference.' },
    { target: '.gallery-topbar a[href="gallery.html"]', title: 'Visit the Gallery',
      text: 'See published art from the community outside the contests.' },
  ] },
  { id: 'challenge-details', title: 'Challenge details', steps: [
    { target: '#challenge-view .challenge-details h2', title: 'Read the prompt',
      text: 'Check what to draw. Image challenges show a pixel reference you can use.' },
    { target: '#challenge-view .challenge-rules', title: 'Check the rules',
      text: 'Review the deadline, grid size, allowed colours, and how the result is ranked.' },
    { target: '#challenge-view .challenge-details .gallery-actions', title: 'Enter the challenge',
      text: 'During the drawing stage, open its canvas and submit one finished entry before time runs out.' },
    { target: '#challenge-view .challenge-entry', title: 'Vote or see rankings',
      text: 'After drawing closes, vote when allowed or return for the final standings.' },
  ] },
];

export const townTours = [
  { id: 'town-square', title: 'Town Square', steps: [
    { target: '#town-compose summary', title: 'Start a conversation',
      text: 'Sign in, open this panel, and choose Discussion or Looking for collaborators. Add a clear title and explain your idea.' },
    { target: '#town-feed .town-filters', title: 'Choose what to see',
      text: 'Recent shows every conversation. Following shows posts from artists you follow. Collaborate finds teams. My requests tracks your applications.' },
    { target: '#town-posts', title: 'Read and reply',
      text: 'Open a post to read the full conversation and leave a reply. You can browse even without signing in.' },
    { target: '.town-aside a[href="blank.html"]', title: 'Draw together',
      text: 'Hosts create a Room from the canvas. Artists ask to join from a collaboration post, and the host chooses who can enter that Room.' },
    { target: '.gallery-topbar [data-account-open]', title: 'Your account',
      text: 'Sign in to post or reply. If you host a collaboration request, you can mark it filled when your team is ready.' },
  ] },
  { id: 'town-detail', title: 'Conversation', steps: [
    { target: '#town-detail > .town-card', title: 'Read the post',
      text: 'See the full idea, its author, and whether a collaboration request is still open.' },
    { target: '#town-detail .town-join', title: 'Request to join',
      text: 'Ask the host to join. Hosts review requests and choose a Room for each accepted artist. Accepted artists can open their Room here.' },
    { target: '#town-detail .town-replies', title: 'Follow the replies',
      text: 'Read the discussion here. Use Earlier replies when a conversation has many messages.' },
    { target: '#town-detail .town-reply-form', title: 'Add your reply',
      text: 'Sign in to offer help or share feedback. Closed collaboration requests no longer accept replies.' },
    { target: '#town-detail .town-actions', title: 'Manage your post',
      text: 'If this is your collaboration request, mark it filled or reopen it. You can also remove your own post.' },
    { target: '#town-detail .town-detail__back', title: 'Back to Town Square',
      text: 'Return to the notice board to find more discussions and collaboration requests.' },
  ] },
];
