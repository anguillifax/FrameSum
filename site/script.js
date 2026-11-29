// =============================================================================
// Frame Duration
// =============================================================================

class FrameDuration {
	constructor(seconds, frames) {
		if (seconds < 0) throw new Error(`Seconds was negative '${seconds}'`);
		if (frames < 0) throw new Error(`Frames was negative '${frames}'`);
		this._frames = Math.trunc(frames) % 24;
		this._seconds = seconds + Math.trunc(frames / 24);
	}

	get frames() {
		return this._frames;
	}

	get seconds() {
		return this._seconds;
	}

	toString() {
		return `${this.seconds}+${this.frames}`;
	}

	toNumber(duration) {
		return this.seconds + (this.frames / 24);
	}

	static add(a, b) {
		return new FrameDuration(a.seconds + b.seconds, a.frames + b.frames);
	}

	static fromString(input) {
		{
			// Parse `00+0` format
			const m = input.match(/^(\d+)\+(\d+)$/);
			if (m) {
				const secRaw = m[1].trimStart('0');
				const seconds = Number(secRaw);

				const frRaw = m[2].trimStart('0');
				const frames = Number(frRaw);

				return new FrameDuration(seconds, frames);
			}
		}

		{
			// Parse `0.0` format
			const m = input.match(/^\d*\.\d*$/);
			if (m) {
				const t = Number(m[0]);

				const seconds = Math.floor(t);

				const frames = Math.round((t % 1) * 24);

				return new FrameDuration(seconds, frames);
			}
		}

		{
			// Parse `0fr` format
			const m = input.match(/^(\d+)fr?$/);
			if (m) {
				const frames = Number(m[1]);
				return new FrameDuration(0, frames);
			}
		}

		{
			// Parse `0` format
			const m = input.match(/^(\d+)$/);
			if (m) {
				const seconds = Number(m[0]);
				return new FrameDuration(seconds, 0);
			}
		}

		throw new Error(`Unrecognized duration format '${input}'`);
	}
}

// =============================================================================
// Formatting Helpers
// =============================================================================

function toZeroPadded(value, width = 2) {
	return String(value).padStart(width, '0');
}

function toTimecode(duration) {
	const ONE_HOUR_IN_SECONDS = 3600;

	const hours = Math.floor(duration / ONE_HOUR_IN_SECONDS);
	const minutes = Math.floor((duration % ONE_HOUR_IN_SECONDS) / 60);
	const seconds = Math.floor(duration % 60);
	const remainder = duration % 1;

	const m = toZeroPadded(minutes);
	const s = toZeroPadded(seconds);
	const r = Math.round(remainder * 10);
	return `${hours}:${m}:${s}.${r}`;
}

// =============================================================================
// Element Control
// =============================================================================

function setErrorText(value) {
	const elem = document.getElementById('error-info');

	if (value === null) {
		elem.hidden = true;
	}
	else {
		elem.textContent = value;
		elem.hidden = false;
	}
}

function setSumText(value) {
	const elemFrames = document.getElementById('output-frames');
	const elemSeconds = document.getElementById('output-seconds');
	const elemTimecode = document.getElementById('output-timecode');

	const v = value ?? new FrameDuration(0, 0);

	elemFrames.textContent = v.toString();

	elemSeconds.textContent = `${v.toNumber().toFixed(2)}s`;

	const timecode = toTimecode(v.toNumber());
	elemTimecode.textContent = timecode;
}

function setDebugText(durationArr) {
	const elemHeading = document.getElementById('debug-heading');
	const elemText = document.getElementById('debug-text');

	if (durationArr === null) {
		elemText.innerHTML = '';
		elemText.textContent = '(error)';
		elemHeading.innerText = 'No Entries';
	}
	else if (durationArr.length == 0) {
		elemText.innerHTML = '';
		elemText.textContent = '(empty)';
		elemHeading.innerText = 'No Entries';
	}
	else {
		elemText.innerHTML = '';
		for (const d of durationArr) {
			const o = document.createElement('p');
			o.innerText = `${d[0]} (${d[1]})`;
			o.classList.add('debug-term');
			elemText.append(o);
		}
		elemHeading.innerText = `Entries: ${durationArr.length}`;
	}
}

// =============================================================================
// Main Logic
// =============================================================================

function calculateAndDisplay(formText) {
	try {
		const parseResult = formText
			.split(/\,|\s+/)
			.map(x => x.trim())
			.filter(x => x.length > 0)
			.map(x => [FrameDuration.fromString(x), x]);

		const durations = parseResult
			.map(x => x[0]);

		const sum = durations
			.reduce((prev, cur) => FrameDuration.add(prev, cur), new FrameDuration(0, 0));

		setErrorText(null);
		setSumText(sum);
		setDebugText(parseResult);
	} catch (e) {
		setErrorText(e.message);
		setSumText(null);
		setDebugText(null);
	}
}

// =============================================================================
// Initialization
// =============================================================================

document.getElementById("input-form").onsubmit = function (event) {
	event.preventDefault();
	const text = document.getElementById("text-input").value;
	calculateAndDisplay(text);
};

document.getElementById('text-input').addEventListener('keydown', function (event) {
	if (event.key === 'Enter' && !event.shiftKey) {
		event.preventDefault();
		const text = document.getElementById("text-input").value;
		calculateAndDisplay(text);
	}
});