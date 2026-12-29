# DOM Effects with Laravel Blade and Vite

Laravel can keep rendering Blade and handling requests on the server while DOM Effects adds small interactions to the rendered HTML. This guide builds an authenticated profile form that displays a loading state and Laravel validation errors without a page reload. With JavaScript disabled, its ordinary POST still works.

DOM Effects is a JavaScript package, not a Laravel/Composer package. Use this in an existing Laravel application configured with Vite and session authentication, using a User model with a writable `name` property (as in the default model). The example does not require a new database table.

## Install

In your Laravel project:

```bash
# Install the same version used by this guide.
npm install @yazan.alnughnugh/dom-effects@0.3.0
```

Add the import to your existing entry file; keep its other imports.

```js
// resources/js/app.js
// The automatic entry point mounts DOM Effects when the page is ready.
import '@yazan.alnughnugh/dom-effects/auto';
```

Make sure the Blade layout includes the entry file once. The complete example below uses `@vite('resources/js/app.js')`. Run `npm run dev` during development and `npm run build` for deployment. See the [Laravel Vite documentation](https://laravel.com/docs/vite) for entry configuration.

## Add a normal Laravel form endpoint

Append these routes to `routes/web.php` in the example application (reuse existing imports rather than duplicating them). Use the web middleware stack and your existing authentication, so the user can change only their own profile.

```php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Keep both routes behind Laravel authentication.
Route::middleware('auth')->group(function () {
    // Render the profile using the signed-in user.
    Route::get('/dom-effects-profile', function (Request $request) {
        return view('dom-effects-profile', ['user' => $request->user()]);
    })->name('dom-effects.profile');

    Route::post('/dom-effects-profile', function (Request $request) {
        // Validate on the server before changing the model.
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
        ]);

        // Only update the authenticated account using validated data.
        $user = $request->user();
        $user->name = $validated['name'];
        $user->save();

        // DOM Effects requests JSON; return a response it can bind to save.data.
        if ($request->expectsJson()) {
            return response()->json(['message' => 'Profile saved.']);
        }

        // Without JavaScript, preserve normal form navigation and flash feedback.
        return redirect()->route('dom-effects.profile')
            ->with('status', 'Profile saved.');
    })->name('dom-effects.profile.update');
});
```

Laravel remains responsible for authorization, CSRF checking, validation, persistence and responding to an expired session. The same action returns a JSON response for the enhanced form and a redirect with flash feedback for a regular browser form submission. An invalid JSON request receives Laravel's normal 422 JSON validation response; regular form requests redirect with errors.

## Create the Blade view

Save as `resources/views/dom-effects-profile.blade.php`. If integrating into an existing layout, keep only the form and messages and avoid adding a second Vite import.

<!-- laravel-profile-view -->
```blade
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Edit profile</title>
    {{-- Load the Vite entry that automatically initializes DOM Effects. --}}
    @vite('resources/js/app.js')
</head>
<body>
<main>
    <h1>Edit profile</h1>

    {{-- Show the flash message after a traditional form submission. --}}
    @if (session('status'))
        <p role="status">{{ session('status') }}</p>
    @endif

    {{-- Scope request state to this form. The submit rule prevents navigation only when FX is active. --}}
    <form action="{{ route('dom-effects.profile.update') }}" method="post"
          fx-scope fx-state='{"save":{"status":"idle"}}'
          fx="submit.prevent: submit-json(save)">
        {{-- Laravel generates a CSRF field; submit-json includes it in the form body. --}}
        @csrf

        {{-- old() keeps the submitted value after a normal validation redirect. --}}
        <label for="name">Display name</label>
        <input id="name" name="name" required maxlength="80"
               value="{{ old('name', $user->name) }}"
               aria-describedby="server-name-error name-error">
        {{-- Display the server-rendered validation error only before an AJAX request. --}}
        <p id="server-name-error" role="alert"
           fx-bind="visible: save.status(idle)">{{ $errors->first('name') }}</p>
        {{-- Read the first field validation error from the JSON response. --}}
        <p id="name-error" role="alert"
           fx-bind="text: save.data.errors.name.0"></p>

        {{-- Prevent duplicate clicks while the request is in flight. --}}
        <button type="submit" fx-bind="disabled: save.status(loading)">Save</button>
        {{-- Bind loading, success, and general failure to the same request state. --}}
        <p role="status" hidden fx-bind="visible: save.status(loading)">Saving…</p>
        <p role="status" hidden fx-bind="visible: save.status(success)">Profile saved.</p>
        <p role="alert" fx-bind="text: save.error"></p>
    </form>
</main>
</body>
</html>
```

The parts that use DOM Effects are the attributes on the form, the button and the feedback elements. Everything else is a standard Blade form. The native submit button works with keyboard activation as well as a pointer.

- `@csrf` supplies the hidden token; `submit-json(save)` sends it together with the form fields using multipart FormData and asks for JSON with an Accept header. It does not send JSON as its request body.
- The named form state is isolated by `fx-scope`. The disabled button follows the request's loading state and is restored on a result.
- Laravel's field validation response is read by the text binding; it is not interpreted as HTML.
- A successful save shows the success message only after the server confirms success. Failed or network requests keep error feedback visible instead.
- Without JavaScript, the form submits normally. Laravel redirects back with validation errors, or to the profile page with a flash message.

Open `/dom-effects-profile` as a signed-in user. Test a valid name, a server-side validation failure (for example, send a whitespace-only value), a network failure, and the native submission with JavaScript disabled. Exercise these on a local test account rather than production user data.

The example was exercised in a disposable Laravel 13.49.0 application with PHP 8.4.29, Vite 8.4.6 and DOM Effects 0.3.0 using Chromium 141. The production bundle, authenticated save, persisted SQLite value, real validation response, rejected missing and invalid CSRF tokens, and native form redirects were verified. This is not a claim of Livewire or cross-browser compatibility.

## Use Blade safely

Keep declarative rules as trusted, developer-authored markup. Use Blade's escaped `{{ ... }}` output for values; do not interpolate untrusted data into rule expressions, target selectors, or action names. DOM Effects is not an HTML sanitizer, authorization layer, CSRF bypass or server-side validation replacement. If an endpoint requires duplicate-write protection, implement it on the server; aborting a browser request cannot undo a request the server has already processed.

For HTML validation, run the [HTML checker](./tooling.html) on rendered HTML, not unexpanded Blade directives.

## When to choose DOM Effects

Choose DOM Effects when you want small declarative actions, staged animations, cross-element effects or isolated local state in Blade-rendered markup. Alpine.js already provides reactive component state and JavaScript expression-based behavior; if your project uses it comfortably, there is no reason to replace it just to use DOM Effects. For server-driven components, Livewire may be a better fit. Keep the state ownership of different libraries separate.

The auto entry point observes dynamically inserted markup; a host application can instead manage mounting explicitly with `createEffects(root)`, `refresh()` and `destroy()` as documented in the [integration guide](./integration.html). Do not assume compatibility with Livewire morphing or navigation, or with another library's managed subtree: test the specific lifecycle and browser combination first.

## Further reading

- [Forms and JSON requests](./forms.html) for method spoofing, response formats, request cancellation and status fields.
- [Event rules](./events.html) and [state bindings](./state.html) for local interactions.
- [Laravel validation](https://laravel.com/docs/validation) and [CSRF protection](https://laravel.com/docs/csrf) for server-side requirements.
