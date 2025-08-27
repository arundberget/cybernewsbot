import dotenv from 'dotenv';
dotenv.config();

import { Client as PGClient } from 'pg';

import DiscordJS from 'discord.js';

import { Client, GatewayIntentBits, EmbedBuilder } from 'discord.js';

import fetch from 'node-fetch';

import Parser from 'rss-parser';

import cron from 'node-cron';

const client = new Client({
	intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
});

const parser = new Parser();
const CHANNEL_ID = process.env.CHANNEL_ID;

const feeds = [ // change sources if needed
	{
		name: "The Hacker News",
		url: "https://feeds.feedburner.com/TheHackersNews",
		icon: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjucioIaLjDLMVbAzsIDpaYM754ZmWwLu6oPFfZ95bcJQK9paBjdrkpQnnjTExUWJbExlV10x25riYersOaWF_TFGCFvlw52qXMvrNMGacAb6nkP1RBTMGL1yWdvoajXbj5qf4U9O_sH6tH-BxNpOveZnxMT6bVDX57FaKB1jFlbPExVQgmA4HKKuROJA/s1700/THN.jpg",
		homepage: "https://thehackernews.com/"
	},
//	{
//		name: "The DFIR Report", url: "https://thedfirreport.com/feed/", icon: "https://store.thedfirreport.com/cdn/shop/files/logo_a87a2d6e-c048-40b3-97ef-191785fc8539.jpg?v=1694783543&width=600"
//	},

];

const pgClient = new PGClient({
	user: process.env.PG_USER,
	password: process.env.PG_PASSWORD,
	host: process.env.PG_HOST,
	port: process.env.PG_PORT,
	database: process.env.PG_DATABASE,
});

await pgClient.connect();

async function ensureTable(client) {
	await client.query(`
		CREATE TABLE IF NOT EXISTS posted_articles (
			guid TEXT PRIMARY KEY
		);
	`);
}

async function articleAlreadyPosted(client, guid) {
	const res = await client.query(`SELECT 1 FROM posted_articles WHERE guid = $1`, [guid]);
	return res.rowCount > 0;
}

async function saveArticleGuid(client, guid) {
	await client.query(`INSERT INTO posted_articles (guid) VALUES ($1) ON CONFLICT DO NOTHING`, [guid]);
}

function trimToWordBoundary(text, maxLength) {
        if (!text) return '';
        if (text.length <= maxLength) return text;
        const trimmed = text.slice(0, maxLength);
        const lastSpace = trimmed.lastIndexOf(' ');
        return trimmed.slice(0, lastSpace) + '...';
}

client.once('ready', () => {
	console.log(`✅ Successfully logged in as ${client.user.tag}`);

	cron.schedule('0 15 * * *', async () => { // change turnaround time if needed
		console.log('Running scheduled news job...');

		try {
			await ensureTable(pgClient);

			const channel = await client.channels.fetch(CHANNEL_ID);

			for (const feed of feeds) {
				try {
					const parsed = await parser.parseURL(feed.url);
					
					const items = parsed.items
						.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
						.slice(0, 10);

					if (!items.length) {
						console.warn(`No entries found for ${feed.name}`);
						continue;
					}
					
					let posted = false;

					for (const item of items) {
						const guid = item.guid || item.link;
						if (await articleAlreadyPosted(pgClient, guid)) {
							console.log(`Skipping duplicate: ${guid}`);
							continue;
						}
						
						const title = item.title || 'Untitled';
						const summary = trimToWordBoundary(item.contentSnippet, 205);
						const link = `[Read more](${item.link})`;
						const pubDate = new Date(item.pubDate || Date.now());

						const embed = new EmbedBuilder()
							.setTitle(` ${title}`)
							.setDescription(`${summary} ${link}`)
							.setColor(0x0055ff)
							.setFooter({ text: feed.name })
							.setTimestamp(pubDate);

						if (feed.icon) {
							embed.setAuthor({
								name: feed.name,
								iconURL: feed.icon,
								url: feed.homepage
							});
						}

						const imageUrl = item.enclosure?.url;
						if (imageUrl) {
							embed.setImage(imageUrl);
						}

						await channel.send({ embeds: [embed] });

						await saveArticleGuid(pgClient, guid);
						console.log(`Posted new article: ${guid}`);
						posted = true;
						break;
					}

					if (!posted) {
						console.log('No new articles to post.');
					}
				} catch (err) {
					console.error(`Failed to post ${feed.name}: `, err);
				}
			}
		} catch (err) {
			console.error('Global failure: ', err);
		}
	});
});

client.login(process.env.DISCORD_TOKEN)
