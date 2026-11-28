const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

export async function onRequestGet({ request }) {
    const source = new URL(request.url).searchParams.get('url');
    let poster;
    try {
        poster = new URL(source);
    } catch {
        return new Response('Invalid poster URL', { status: 400 });
    }

    if (poster.protocol !== 'https:' || poster.port || poster.username || poster.password ||
        !/^img\d*\.doubanio\.com$/.test(poster.hostname)) {
        return new Response('Invalid poster URL', { status: 400 });
    }

    let upstream;
    try {
        upstream = await fetch(poster, {
            headers: { Referer: 'https://movie.douban.com/' },
            redirect: 'manual',
        });
    } catch {
        return new Response('Poster request failed', { status: 502 });
    }

    const imageType = upstream.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    if (!upstream.ok || !IMAGE_TYPES.has(imageType)) {
        return new Response('Poster unavailable', { status: 502 });
    }

    return new Response(upstream.body, {
        headers: {
            'Content-Type': imageType,
            'Cache-Control': 'public, max-age=86400',
            'X-Content-Type-Options': 'nosniff',
        },
    });
}
