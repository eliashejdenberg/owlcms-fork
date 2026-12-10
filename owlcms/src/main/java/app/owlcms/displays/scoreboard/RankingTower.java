/*******************************************************************************
 * Copyright © 2009-present Jean-François Lamy
 *
 * Licensed under the Non-Profit Open Software License version 3.0  ("NPOSL-3.0")
 * License text at https://opensource.org/licenses/NPOSL-3.0
 *******************************************************************************/
package app.owlcms.displays.scoreboard;

import org.slf4j.LoggerFactory;

import com.vaadin.flow.component.Tag;
import com.vaadin.flow.component.dependency.JsModule;

import ch.qos.logback.classic.Logger;

/**
 * Ranking tower: narrow vertical ranking of the lifting group for the lift in progress (video overlay).
 *
 * Uses the same data as the scoreboard; ranking and layout are done in the web component.
 */
@SuppressWarnings("serial")
@Tag("rankingtower-template")
@JsModule("./components/RankingTower.js")
@JsModule("./components/AudioContext.js")

public class RankingTower extends Results {

	Logger logger = (Logger) LoggerFactory.getLogger(RankingTower.class);

	public RankingTower() {
	}

}
