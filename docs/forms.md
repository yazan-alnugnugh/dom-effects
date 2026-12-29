# Forms and JSON requests

Use `load-json` to read data into state. Use `submit-json` to send form fields to a same-origin server and show the result to the user.

## Read data into a preview

```html
<!-- Isolate the loaded profile in this component. -->
<section fx-scope>
  <!-- Fetch JSON first; reveal the named panel after loading succeeds. -->
  <button type="button"
    fx="click: load-json(./profile.json,profile) | show -> ref(profile)">
    Load profile
  </button>
  <!-- Read the name from the stored profile object. -->
  <p fx-ref="profile" hidden>
    Welcome, <strong fx-bind="text: profile.name"></strong>
  </p>
</section>
```

If `profile.json` contains `{"name":"Maya"}`, the GET request stores the returned object in `profile`. The binding writes `Maya` into the name field. The next stage shows the paragraph only after the request succeeds. A failed lookup reports an error through the runtime’s [onError handler](./api-on-error.html).

### Track a GET request

Add a third key to use the form result shape for reads. For example, `load-json(/api/items,items,request,q,$state.query)` writes the returned list to `items` and exposes `request.status`, `request.data`, `request.error`, and `request.httpStatus`. The optional query pair sets `q` from state and encodes it as a URL parameter. Use a different name for each key.

## Send a form and display its result

```html
<!-- The named save key holds request status and response data. -->
<form fx-scope action="/api/profile" method="post"
  fx-state='{"save":{"status":"idle"}}'
  fx="submit.prevent: submit-json(save)">
  <label for="display-name">Display name</label>
  <input id="display-name" name="name" required
    aria-describedby="display-name-error">
  <!-- Display the first field error from a JSON validation response. -->
  <p id="display-name-error" fx-bind="text: save.data.errors.name.0"></p>

  <!-- Disable submitting while the current request is loading. -->
  <button type="submit" fx-bind="disabled: save.status(loading)">Save</button>
  <!-- Use request status to select feedback without manual DOM updates. -->
  <p role="status" hidden fx-bind="visible: save.status(loading)">Saving…</p>
  <p role="status" hidden fx-bind="visible: save.status(success)">Profile saved.</p>
  <p role="alert" fx-bind="text: save.error"></p>
</form>
```

1. Browser validation checks the required field first. The form’s rule runs after that check passes.
2. `.prevent` keeps the page in place. The action sends the named fields as multipart `FormData`, including files and the clicked submitter’s name and value when applicable.
3. `save.status` switches to `loading`. The button is disabled and the loading message becomes visible.
4. A successful response switches the state to `success`. If validation fails on the server, the state becomes `error` and the response JSON stays available under `save.data`.

The action’s name refers to **the JSON response**. Configure the endpoint to accept multipart form data. Return JSON directly instead of redirecting to another page.

## Return predictable server responses

On success, return `200 OK` (or `201 Created`) with a JSON content type. For example:

```json
{"name":"Maya"}
```

On a validation error, return `422 Unprocessable Content`. The application decides the validation payload shape. A common structure, used by Laravel, is:

```json
{
  "message": "The supplied data is invalid.",
  "errors": {
    "name": ["That display name is already taken."]
  }
}
```

Here `save.data.errors.name.0` reads the first entry of the `name` error array. If your API stores a single string per field, use `save.data.errors.name`. A successful `204` or `205` response has no JSON body and leaves `save.data` as `null`.

## Understand the result key

| Field | What goes into it |
| --- | --- |
| `status` | `loading` once the request starts, then `success` or `error`. An aborted request resets its pending state to `idle`. Set the starting state with `fx-state`. |
| `data` | The parsed response JSON, including JSON supplied with an HTTP error. It is null when no JSON payload is available. |
| `error` | A general error message, or null when the request has no error. Use `data` for field-specific messages. |
| `httpStatus` | The response’s numeric HTTP status, or null when no response was received. |

Keep each form in its own `fx-scope` when several forms use the same result key. A new run of the same rule aborts the previous client-side request. The server may already have processed that request. Handle duplicate writes on the server when the operation requires it.

## Create or update a record

Use `method="post"` with `submit-json(save)` to create a record. For an update endpoint that accepts multipart PATCH, use `submit-json(save,PATCH)`. The supported method overrides are POST, PUT, PATCH, and DELETE.

If your Laravel endpoint expects a POST with method spoofing, keep `method="post"` and include the Blade `@method('PATCH')` and `@csrf` directives where required. The hidden fields become part of the same form data. Authentication and authorization apply on your server just as they do for a normal form.

See the [submit-json example](./action-submit-json.html) and the [load-json live demo](./action-load-json.html) for their individual syntax and markup.
