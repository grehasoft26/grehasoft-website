<?php
/**
 * Plugin Name: Grehasoft Service Sections Builder
 * Description: Visual section builder for the Services custom post type backed by the ACF Free `service_sections_json` textarea field.
 * Version: 1.0.3
 * Author: Grehasoft
 * Requires at least: 6.2
 * Requires PHP: 7.4
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'GS_SSB_VERSION', '1.0.3' );
define( 'GS_SSB_META_KEY', 'service_sections_json' );
define( 'GS_SSB_POST_TYPE', 'services' );
define( 'GS_SSB_NONCE_ACTION', 'gs_ssb_save_sections' );
define( 'GS_SSB_NONCE_NAME', 'gs_ssb_nonce' );

/**
 * Supported layout keys (must stay in sync with lib/service-sections/types.ts).
 *
 * @return string[]
 */
function gs_ssb_allowed_layouts() {
	return array(
		'service_hero',
		'intro_split',
		'card_grid',
		'media_features',
		'text_band',
		'icon_grid',
		'process_steps',
		'tech_groups',
		'proof',
		'location_band',
		'faq',
		'final_cta',
		'rich_text',
	);
}

/**
 * Register meta for REST API visibility as a safeguard alongside ACF Free's `show_in_rest: 1`.
 */
function gs_ssb_register_meta() {
	register_post_meta(
		GS_SSB_POST_TYPE,
		GS_SSB_META_KEY,
		array(
			'type'              => 'string',
			'single'            => true,
			'show_in_rest'      => true,
			'sanitize_callback' => 'gs_ssb_sanitize_meta_value',
			'auth_callback'     => function () {
				return current_user_can( 'edit_posts' );
			},
		)
	);
}
add_action( 'init', 'gs_ssb_register_meta' );

/**
 * Expose Yoast SEO's stored `_yoast_wpseo_canonical` post meta as a read-only
 * REST field (`yoast_canonical`) on the `services` CPT so the headless Next.js
 * frontend can read the canonical URL while WordPress remains `noindex`.
 */
function gs_ssb_register_yoast_canonical_rest_field() {
	register_rest_field(
		GS_SSB_POST_TYPE,
		'yoast_canonical',
		array(
			'get_callback'    => function ( $object ) {
				$post_id = isset( $object['id'] ) ? (int) $object['id'] : 0;
				if ( $post_id <= 0 ) {
					return '';
				}
				$canonical = get_post_meta( $post_id, '_yoast_wpseo_canonical', true );
				return is_string( $canonical ) ? trim( $canonical ) : '';
			},
			'update_callback' => null,
			'schema'          => array(
				'description' => 'Read-only Yoast SEO canonical URL stored in _yoast_wpseo_canonical.',
				'type'        => 'string',
				'context'     => array( 'view', 'edit' ),
				'readonly'    => true,
			),
		)
	);
}
add_action( 'rest_api_init', 'gs_ssb_register_yoast_canonical_rest_field' );

/**
 * Preserve raw JSON string without wp_kses mangling quotes or slashes.
 *
 * @param mixed $value Raw meta value.
 * @return string
 */
function gs_ssb_sanitize_meta_value( $value ) {
	if ( ! is_string( $value ) ) {
		return '';
	}
	return trim( $value );
}

/**
 * Register the visual Service Sections Builder meta box on the `services` CPT.
 */
function gs_ssb_add_meta_box() {
	add_meta_box(
		'gs_service_sections_builder',
		__( 'Service Sections Builder', 'grehasoft' ),
		'gs_ssb_render_meta_box',
		GS_SSB_POST_TYPE,
		'normal',
		'high'
	);
}
add_action( 'add_meta_boxes', 'gs_ssb_add_meta_box' );

/**
 * Enqueue Media Library + builder assets strictly on `services` edit screens.
 *
 * @param string $hook Current admin page hook.
 */
function gs_ssb_enqueue_assets( $hook ) {
	if ( 'post.php' !== $hook && 'post-new.php' !== $hook ) {
		return;
	}
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $screen || GS_SSB_POST_TYPE !== $screen->post_type ) {
		return;
	}

	$post_id = isset( $_GET['post'] ) ? absint( $_GET['post'] ) : 0;
	wp_enqueue_media( $post_id ? array( 'post' => $post_id ) : array() );

	$base_url = plugin_dir_url( __FILE__ );
	wp_enqueue_style(
		'gs-ssb-builder',
		$base_url . 'assets/builder.css',
		array(),
		GS_SSB_VERSION
	);
	wp_enqueue_script(
		'gs-ssb-builder',
		$base_url . 'assets/builder.js',
		array( 'jquery', 'media-editor' ),
		GS_SSB_VERSION,
		true
	);
}
add_action( 'admin_enqueue_scripts', 'gs_ssb_enqueue_assets' );

/**
 * Render the Service Sections Builder meta box container.
 *
 * @param WP_Post $post Current post object.
 */
function gs_ssb_render_meta_box( $post ) {
	wp_nonce_field( GS_SSB_NONCE_ACTION, GS_SSB_NONCE_NAME );
	$raw_json = get_post_meta( $post->ID, GS_SSB_META_KEY, true );
	if ( ! is_string( $raw_json ) ) {
		$raw_json = '';
	}
	?>
	<div id="gs-ssb-root" class="gs-ssb-root" data-post-id="<?php echo esc_attr( (string) $post->ID ); ?>">
		<textarea
			id="gs-ssb-storage"
			name="gs_ssb_json"
			class="gs-ssb-hidden-storage"
			aria-hidden="true"
		><?php echo esc_textarea( $raw_json ); ?></textarea>
		<noscript>
			<p class="notice notice-warning">
				<?php esc_html_e( 'JavaScript is required to use the visual Service Sections Builder. You can still edit the Service Sections JSON field directly below.', 'grehasoft' ); ?>
			</p>
		</noscript>
	</div>
	<?php
}

/**
 * Validate and persist `service_sections_json` when saving a `services` post.
 *
 * @param int $post_id Saved post ID.
 */
function gs_ssb_save_post( $post_id ) {
	if ( ! isset( $_POST[ GS_SSB_NONCE_NAME ] ) ) {
		return;
	}
	if ( ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST[ GS_SSB_NONCE_NAME ] ) ), GS_SSB_NONCE_ACTION ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( wp_is_post_revision( $post_id ) ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	if ( ! isset( $_POST['gs_ssb_json'] ) ) {
		return;
	}

	$raw = trim( (string) wp_unslash( $_POST['gs_ssb_json'] ) );

	// Allow explicitly clearing the field to empty.
	if ( '' === $raw ) {
		update_post_meta( $post_id, GS_SSB_META_KEY, '' );
		return;
	}

	$decoded = json_decode( $raw, true );
	if ( JSON_ERROR_NONE !== json_last_error() || ! is_array( $decoded ) ) {
		set_transient(
			'gs_ssb_error_' . get_current_user_id(),
			__( 'Service Sections JSON could not be saved because it is not a valid JSON array. Previous saved data was preserved.', 'grehasoft' ),
			60
		);
		return;
	}

	$allowed = gs_ssb_allowed_layouts();
	$errors  = array();
	foreach ( $decoded as $index => $row ) {
		if ( ! is_array( $row ) ) {
			$errors[] = sprintf( 'Section #%d must be an object.', $index + 1 );
			continue;
		}
		$layout = isset( $row['acf_fc_layout'] ) && is_string( $row['acf_fc_layout'] ) ? $row['acf_fc_layout'] : '';
		if ( ! in_array( $layout, $allowed, true ) ) {
			$errors[] = sprintf( 'Section #%d has an unsupported layout "%s".', $index + 1, $layout );
		}
	}

	if ( ! empty( $errors ) ) {
		set_transient(
			'gs_ssb_error_' . get_current_user_id(),
			implode( ' ', $errors ),
			60
		);
		return;
	}

	$normalized = wp_json_encode( array_values( $decoded ), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT );
	if ( false === $normalized ) {
		return;
	}

	// Store in the exact ACF meta key (wp_slash compensates for update_post_meta's internal wp_unslash).
	update_post_meta( $post_id, GS_SSB_META_KEY, wp_slash( $normalized ) );
}
add_action( 'save_post_' . GS_SSB_POST_TYPE, 'gs_ssb_save_post', 20 );

/**
 * Display validation errors saved during the previous post save request.
 */
function gs_ssb_admin_notices() {
	$key   = 'gs_ssb_error_' . get_current_user_id();
	$error = get_transient( $key );
	if ( ! $error ) {
		return;
	}
	delete_transient( $key );
	printf(
		'<div class="notice notice-error is-dismissible"><p><strong>%s:</strong> %s</p></div>',
		esc_html__( 'Service Sections Builder', 'grehasoft' ),
		esc_html( $error )
	);
}
add_action( 'admin_notices', 'gs_ssb_admin_notices' );
