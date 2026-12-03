// =============================================================================
// Duration Tools
// =============================================================================

// Duration tuple allowed variants
//   ['frames', frames: integer]
//   ['seconds', seconds: float]

function parseDuration(input) {
	{
		// Parse `00+0` format
		const m = input.match(/^(\d+)\+(\d+)$/);
		if (m) {
			const secRaw = m[1].trimStart('0');
			const seconds = Number(secRaw);

			const frRaw = m[2].trimStart('0');
			const frames = Number(frRaw);

			const total = (seconds * 24) + frames;

			return ['frames', total];
		}
	}

	{
		// Parse `0.0` format
		const m = input.match(/^\d*\.\d*$/);
		if (m) {
			const seconds = Number(m[0]);

			return ['seconds', seconds];
		}
	}

	{
		// Parse `0fr` format
		const m = input.match(/^(\d+)fr?$/);
		if (m) {
			const frames = Number(m[1]);
			return ['frames', frames];
		}
	}

	{
		// Parse `0` format
		const m = input.match(/^(\d+)$/);
		if (m) {
			const seconds = Number(m[0]);
			return ['seconds', seconds];
		}
	}

	throw new Error(`Unrecognized duration format '${input}'`);
}

function addDurationsIntoFrames(durations) {
	let frameSum = 0;
	let secondSum = 0.0;

	for (const [type, value] of durations) {
		if (type === 'frames') {
			frameSum += value;
		} else if (type === 'seconds') {
			secondSum += value;
		} else {
			throw new Error(`Cannot take sum, unrecognized entry (${type}, ${value})`);
		}
	}

	const total = Math.round(secondSum * 24) + frameSum;

	return total;
}

function hasNoDurationAfterConversion(durations) {
	const totalFrames = durations
	.filter(x => x[0] === 'frames')
	.reduce((prev, cur) => prev + cur[1], 0);
	
	const totalSeconds = durations
	.filter(x => x[0] === 'seconds')
	.reduce((prev, cur) => prev + cur[1], 0);
	
	const hasInput = durations.length > 0;
	const noFrames = totalFrames === 0;
	const hasDuration = totalSeconds > 0;
	const roundedToZero = Math.round(totalSeconds * 24) === 0;

	return hasInput && noFrames && hasDuration && roundedToZero;
}

// =============================================================================
// Formatting Helpers
// =============================================================================

function toSecondsFramesString(totalFrames) {
	const seconds = Math.trunc(totalFrames / 24);
	const frames = totalFrames % 24;
	return `${seconds}+${frames}`;
}

function toZeroPadded(value, width) {
	return String(value).padStart(width, '0');
}

function toTimecodeString(totalSeconds) {
	const ONE_HOUR_IN_SECONDS = 3600;

	const hours = Math.floor(totalSeconds / ONE_HOUR_IN_SECONDS);
	const minutes = Math.floor((totalSeconds % ONE_HOUR_IN_SECONDS) / 60);
	const seconds = (totalSeconds % 60).toFixed(1);

	const m = toZeroPadded(minutes, 2);
	const s = toZeroPadded(seconds, 4);
	return `${hours}:${m}:${s}`;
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
	const elemSecFrame = document.getElementById('output-secframe');
	const elemSeconds = document.getElementById('output-seconds');
	const elemTimecode = document.getElementById('output-timecode');

	const totalFrames = value ?? 0;
	const totalSeconds = totalFrames / 24.0;

	elemSecFrame.textContent = toSecondsFramesString(totalFrames);

	elemSeconds.textContent = `${totalSeconds.toFixed(2)}s`;

	const timecode = toTimecodeString(totalSeconds);
	elemTimecode.textContent = timecode;
}

function setNoDurationText(visible) {
	const elem = document.getElementById('warn-noduration');
	elem.hidden = !visible;
}

function setDebugText(infoArr) {
	const elemHeading = document.getElementById('debug-heading');
	const elemText = document.getElementById('debug-text');

	if (infoArr === null) {
		elemText.innerHTML = '';
		elemText.textContent = '(error)';
		elemHeading.innerText = 'No Entries';
	}
	else if (infoArr.length == 0) {
		elemText.innerHTML = '';
		elemText.textContent = '(empty)';
		elemHeading.innerText = 'No Entries';
	}
	else {
		elemText.innerHTML = '';
		for (const [[type, value], original] of infoArr) {
			const o = document.createElement('p');
			if (type === 'frames') {
				o.innerText = `${value}fr ('${original}')`;
			} else if (type === 'seconds') {
				o.innerText = `${value.toFixed(2)}s ('${original}')`;
			} else {
				throw new Error('Unrecognized data format type');
			}
			o.classList.add('debug-term');
			elemText.append(o);
		}
		elemHeading.innerText = `Entries: ${infoArr.length}`;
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
			.map(x => [parseDuration(x), x]);

		const durations = parseResult
			.map(x => x[0]);

		const totalFrames = addDurationsIntoFrames(durations);
		const hasNoDuration = hasNoDurationAfterConversion(durations);

		setSumText(totalFrames);
		setNoDurationText(hasNoDuration);
		setErrorText(null);
		setDebugText(parseResult);
	} catch (e) {
		setSumText(null);
		setDebugText(null);
		setNoDurationText(false);
		setErrorText(e.message);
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