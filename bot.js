const { Telegraf } = require('telegraf');

(async () => {
  // uuid v14 is ESM-only, so it must be loaded with a dynamic import.
  const { v1: uuid1 } = await import('uuid');

  const bot = new Telegraf(process.env.TOKEN);

  bot.start(ctx => {
    const message = `Hello, ${ctx.message.from.username}. Use /help for help.`;
    ctx.reply(message);
  });

  bot.help(ctx => {
    const message = `
    Write me something and I'll send it back to you but in sArCaSm font, so you can copy and paste it.

    Or

    Just type "@sarcybot I want this in sarcasm font" in another chat and I'll do all the things for you.
    `;
    ctx.reply(message);
  });

  bot.on('message', ctx => {
    const msg = ctx.message.text;
    if (msg === '/start' || msg === '/help') {
      return;
    }

    const sarcasm = makeSarcasm(msg);
    ctx.reply(sarcasm);
  });

  bot.on('inline_query', ctx => {
    const sarcasmString = makeSarcasm(ctx.inlineQuery.query);

    if (!sarcasmString) {
      return;
    }

    const option = {
      type: 'article',
      id: uuid1(),
      title: sarcasmString,
      input_message_content: {
        message_text: sarcasmString
      }
    };

    return ctx.answerInlineQuery([option]);
  });

  bot.on('chosen_inline_result', ({ chosenInlineResult }) => {
    console.log(chosenInlineResult);
  });

  function makeSarcasm(string) {
    const sarcasm = [];

    for (let i = 0; i < string.length; i++) {
      if (i % 2 === 0) {
        sarcasm.push(string[i].toUpperCase());
      } else {
        sarcasm.push(string[i].toLowerCase());
      }
    }
    return sarcasm.join('');
  }

  // Keep long polling alive when a single update handler throws. Without this,
  // telegraf v4 rejects handleUpdate, the polling loop stops, and the launch
  // retry below only kicks in after 5 s.
  bot.catch(err => console.error('Error while processing update.', err));

  // In telegraf v4, errors like 401/409 during long polling reject bot.launch()
  // instead of being logged internally like in v3. Catch, log, and retry so a
  // single failure doesn't take the whole bot down.
  function launch() {
    bot.launch().catch(err => {
      console.error('Failed to process updates.', err);
      setTimeout(launch, 5000);
    });
  }

  launch();
})();
