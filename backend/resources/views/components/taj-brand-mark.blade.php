@props([
    'size' => 'md',
])

@php
    $dimensions = match ($size) {
        'sm' => ['box' => '36px', 'radius' => '9px', 'icon' => '22px'],
        'lg' => ['box' => '76px', 'radius' => '18px', 'icon' => '48px'],
        default => ['box' => '44px', 'radius' => '11px', 'icon' => '27px'],
    };
@endphp

<div
    {{ $attributes->merge([
        'style' => "width: {$dimensions['box']}; height: {$dimensions['box']}; border-radius: {$dimensions['radius']}; background: linear-gradient(135deg, #4F46E5 0%, #4338CA 55%, #3730A3 100%); box-shadow: 0 8px 20px -6px rgba(79, 70, 229, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.18); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;",
    ]) }}
    aria-hidden="true"
>
    <svg
        width="{{ $dimensions['icon'] }}"
        height="{{ $dimensions['icon'] }}"
        viewBox="0 0 24 24"
        fill="#FBBF24"
        xmlns="http://www.w3.org/2000/svg"
    >
        <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1s.4-1 1-1h12c.6 0 1 .4 1 1z" />
    </svg>
</div>
