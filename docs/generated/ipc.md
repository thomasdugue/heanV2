# Catalogue IPC

<!-- FICHIER GÉNÉRÉ — NE PAS ÉDITER. Source : les annotations `#[specta::specta]` du Rust. Régénérer : npm run gen -->

V1 appelait ses 86 commandes et ses 17 events par des chaînes de caractères, vérifiées nulle part.
Ici, renommer une commande côté Rust casse la compilation du frontend.

## Commandes (47)

| TypeScript | Rust | Retour |
|---|---|---|
| `appVersion` | `app_version` | `string` |
| `quitApp` | `quit_app` | `void` |
| `sendFeedback` | `send_feedback` | `null` |
| `checkForUpdate` | `check_for_update` | `Publication | null` |
| `listTracks` | `list_tracks` | `Track_Serialize[]` |
| `scanLibrary` | `scan_library` | `RapportDeScan` |
| `recentlyAddedAlbums` | `recently_added_albums` | `string[]` |
| `addLibraryRoot` | `add_library_root` | `string[]` |
| `libraryRoots` | `library_roots` | `string[]` |
| `writeMetadata` | `write_metadata` | `Track_Serialize` |
| `bulkEdit` | `bulk_edit` | `Track_Serialize[]` |
| `excludeTrack` | `exclude_track` | `null` |
| `choisirUnDossier` | `choisir_un_dossier` | `string | null` |
| `exporterPlaylistM3u` | `exporter_playlist_m3u` | `string | null` |
| `networkSources` | `network_sources` | `SourceReseau_Serialize[]` |
| `discoverNasDevices` | `discover_nas_devices` | `Appareil[]` |
| `checkHostReachable` | `check_host_reachable` | `null` |
| `connectToHost` | `connect_to_host` | `string[]` |
| `listRemoteFolder` | `list_remote_folder` | `EntreeDistante[]` |
| `closeNetworkBrowser` | `close_network_browser` | `null` |
| `confirmNetworkSource` | `confirm_network_source` | `SourceReseau_Serialize[]` |
| `saveNetworkPassword` | `save_network_password` | `null` |
| `scanNetworkSource` | `scan_network_source` | `RapportDeScan` |
| `playTracks` | `play_tracks` | `null` |
| `playbackSetPaused` | `playback_set_paused` | `null` |
| `playbackStop` | `playback_stop` | `null` |
| `playbackSeek` | `playback_seek` | `null` |
| `playbackSkip` | `playback_skip` | `null` |
| `setVolume` | `set_volume` | `null` |
| `setEq` | `set_eq` | `null` |
| `setAudioDevice` | `set_audio_device` | `null` |
| `setExclusiveMode` | `set_exclusive_mode` | `null` |
| `refreshAudioDevices` | `refresh_audio_devices` | `null` |
| `playbackState` | `playback_state` | `EtatLecture` |
| `playlists` | `playlists` | `Playlist[]` |
| `createPlaylist` | `create_playlist` | `Playlist` |
| `renamePlaylist` | `rename_playlist` | `Playlist | null` |
| `deletePlaylist` | `delete_playlist` | `null` |
| `addToPlaylist` | `add_to_playlist` | `Playlist | null` |
| `removeFromPlaylist` | `remove_from_playlist` | `Playlist | null` |
| `reorderPlaylist` | `reorder_playlist` | `Playlist | null` |
| `favorites` | `favorites` | `string[]` |
| `setFavorite` | `set_favorite` | `null` |
| `coverForAlbum` | `cover_for_album` | `string | null` |
| `coverForTrack` | `cover_for_track` | `string | null` |
| `forgetCover` | `forget_cover` | `void` |
| `lyricsForTrack` | `lyrics_for_track` | `string | null` |

## Events (0)

Aucun pour l'instant.
