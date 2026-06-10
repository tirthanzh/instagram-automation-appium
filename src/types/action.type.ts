export enum Action {
  REFRESH = 'refresh',
  OPEN_PROFILE = 'open profile',
  OPEN_EXPLORE = 'open explore',
  OPEN_REELS = 'open reels',
  SEARCH_POST = 'search post',
  CREATE_POST = 'create post',
  CREATE_STORY = 'create story',
  GET_COMMENT = 'get comment',
  OPEN_POST = 'open post',
}

export const Position = {
  TOP_LEFT: { x: 0.2, y: 0.2 },
  TOP_RIGHT: { x: 0.8, y: 0.2 },
  BOTTOM_LEFT: { x: 0.2, y: 0.8 },
  BOTTOM_RIGHT: { x: 0.8, y: 0.8 },
  CENTER: { x: 0.5, y: 0.5 },
} as const;
