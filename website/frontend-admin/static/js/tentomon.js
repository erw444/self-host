(function () {
	'use strict';

	var SIZE = 120;             // display size of Tentomon in px
	var PAD = 16;               // margin to keep him away from the viewport edges
	var DRIFT_SPEED = 40;       // slow drift speed, in px per second
	var TELEPORT_PER_SEC = 0.15; // average number of random teleports per second

	angular.module('app')
	.run(['$window', function ($window) {
		var tentomon = null;
		var x = 0, y = 0;   // current position of the top-left corner
		var vx = 0, vy = 0; // drift velocity in px per second
		var lastTime = null;

		function ensureTentomon() {
			if (tentomon) {
				return;
			}

			tentomon = document.createElement('div');
			tentomon.id = 'tentomon';

			var img = document.createElement('img');
			img.src = 'img/Tentomon.gif';
			img.alt = 'Tentomon!';
			tentomon.appendChild(img);

			document.body.appendChild(tentomon);

			tentomon.style.width = SIZE + 'px';
			tentomon.style.height = SIZE + 'px';
		}

		// Pick a new random drift direction.
		function newDrift() {
			var angle = Math.random() * Math.PI * 2;
			vx = Math.cos(angle) * DRIFT_SPEED;
			vy = Math.sin(angle) * DRIFT_SPEED;
		}

		// Jump to a random spot, kept PAD px away from the viewport edges.
		function randomSpot() {
			var maxX = Math.max(PAD, $window.innerWidth - SIZE - PAD);
			var maxY = Math.max(PAD, $window.innerHeight - SIZE - PAD);
			x = PAD + Math.random() * (maxX - PAD);
			y = PAD + Math.random() * (maxY - PAD);
		}

		function applyPosition() {
			tentomon.style.left = Math.floor(x) + 'px';
			tentomon.style.top = Math.floor(y) + 'px';
		}

		function tick(now) {
			if (lastTime === null) {
				lastTime = now;
			}
			// Clamp dt so a backgrounded tab doesn't cause a huge jump.
			var dt = Math.min((now - lastTime) / 1000, 0.1);
			lastTime = now;

			if (Math.random() < TELEPORT_PER_SEC * dt) {
				// Occasionally teleport to a random spot instead of drifting.
				randomSpot();
				newDrift();
			} else {
				// Drift slowly across the screen.
				x += vx * dt;
				y += vy * dt;

				// Wrap around the edges so he keeps moving across the screen.
				var maxX = $window.innerWidth - SIZE;
				var maxY = $window.innerHeight - SIZE;
				if (x < -SIZE) { x = maxX; } else if (x > maxX) { x = -SIZE; }
				if (y < -SIZE) { y = maxY; } else if (y > maxY) { y = -SIZE; }
			}

			applyPosition();
			requestAnimationFrame(tick);
		}

		// Keep him inside the viewport when the window is resized.
		$window.addEventListener('resize', function () {
			var maxX = Math.max(PAD, $window.innerWidth - SIZE - PAD);
			var maxY = Math.max(PAD, $window.innerHeight - SIZE - PAD);
			x = Math.min(Math.max(PAD, x), maxX);
			y = Math.min(Math.max(PAD, y), maxY);
			applyPosition();
		});

		ensureTentomon();
		randomSpot();
		newDrift();
		applyPosition();
		requestAnimationFrame(tick);
	}]);
})();