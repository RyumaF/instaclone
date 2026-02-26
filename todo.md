# Instagram Clone TODO

## Database & Backend
- [x] Design and migrate schema: users (extended), posts, likes, comments, follows, stories, story_views, conversations, messages, hashtags, post_hashtags
- [x] tRPC router: user profile (update avatar, bio, username)
- [x] tRPC router: posts (create, list feed, list by user, delete)
- [x] tRPC router: likes (toggle like, get count)
- [x] tRPC router: comments (add, list, delete)
- [x] tRPC router: follows (follow/unfollow, followers, following, counts)
- [x] tRPC router: stories (create, list, mark viewed, expire after 24h)
- [x] tRPC router: direct messages (conversations, send message, list messages)
- [x] tRPC router: explore (popular posts, suggested users)
- [x] tRPC router: search (users by username, posts by hashtag)
- [x] File upload endpoint for photos and avatars (S3)

## Frontend - Core
- [x] Global CSS design system (colors, typography, spacing)
- [x] App layout with bottom nav (mobile) and left sidebar (desktop)
- [x] Auth page / login prompt for unauthenticated users
- [x] Home feed page with infinite scroll
- [x] Post card component (image, likes, comments, caption, hashtags)
- [x] Post creation modal (upload photo, caption, filter selection)
- [x] User profile page (avatar, bio, stats, photo grid)
- [x] Edit profile modal (avatar, bio, username)

## Frontend - Advanced
- [x] Explore page (popular posts grid, suggested users)
- [x] Stories bar (horizontal scroll, story viewer with progress)
- [x] Story creation
- [x] Direct messages page (conversation list, chat view)
- [x] Search page (user search, hashtag search)
- [x] Notifications page
- [x] Post detail modal (full post view with comments)
- [x] Follow/Unfollow button component
- [x] Hashtag page

## Polish & Quality
- [x] Responsive design (mobile-first)
- [x] Loading skeletons for all data-fetching components
- [x] Empty states for feed, explore, DMs
- [x] Optimistic updates for likes, follows, comments
- [x] Vitest unit tests (8 tests passing)
- [x] Final checkpoint
