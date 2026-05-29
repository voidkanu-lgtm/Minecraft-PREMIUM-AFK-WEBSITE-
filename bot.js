const express = require('express')
const mineflayer = require('mineflayer')

const app = express()

app.use(express.json())

// SABHI BOTS YAHAN STORE HONGE
const bots = {}

// HOME
app.get('/', (req, res) => {
  res.send('Multi Minecraft Bot API Running!')
})

// STATUS
app.get('/status', (req, res) => {

  const botList = Object.keys(bots).map(name => ({
    username: name,
    status: bots[name].status
  }))

  res.json({
    onlineBots: botList.length,
    bots: botList
  })

})

// START BOT
app.post('/start-bot', (req, res) => {

  const {
    host,
    port,
    username,
    password
  } = req.body

  if (!host || !username) {
    return res.json({
      success: false,
      message: 'Host and username required'
    })
  }

  // AGAR BOT PEHLE SE HAI
  if (bots[username]) {
    return res.json({
      success: false,
      message: 'Bot already running'
    })
  }

  createBot(host, port, username, password)

  res.json({
    success: true,
    message: `Bot ${username} starting...`
  })

})

// STOP BOT
app.post('/stop-bot', (req, res) => {

  const { username } = req.body

  if (!bots[username]) {
    return res.json({
      success: false,
      message: 'Bot not found'
    })
  }

  bots[username].bot.quit()

  delete bots[username]

  res.json({
    success: true,
    message: `${username} stopped`
  })

})

// SEND CHAT
app.post('/send-chat', (req, res) => {

  const {
    username,
    message
  } = req.body

  if (!bots[username]) {
    return res.json({
      success: false,
      message: 'Bot offline'
    })
  }

  bots[username].bot.chat(message)

  res.json({
    success: true,
    message: 'Chat sent'
  })

})

// CREATE BOT
function createBot(host, port, username, password) {

  const bot = mineflayer.createBot({
    host: host,
    port: parseInt(port) || 25565,
    username: username,
    version: false
  })

  bots[username] = {
    bot: bot,
    status: 'connecting',
    host,
    port,
    password
  }

  // LOGIN
  bot.on('login', () => {

    console.log(`${username} joined server!`)
    bots[username].status = 'online'

  })

  // SPAWN
  bot.on('spawn', () => {

    console.log(`${username} spawned!`)

    // REGISTER + LOGIN
    setTimeout(() => {

      if (password) {

        bot.chat(`/register ${password} ${password}`)
        console.log(`${username} register sent`)

        setTimeout(() => {

          bot.chat(`/login ${password}`)
          console.log(`${username} login sent`)

        }, 3000)

      }

    }, 5000)

    // ANTI AFK
    setInterval(() => {

      if (!bots[username]) return

      const actions = ['forward', 'back', 'left', 'right']

      const randomAction =
        actions[Math.floor(Math.random() * actions.length)]

      bot.setControlState(randomAction, true)

      if (Math.random() > 0.5) {
        bot.setControlState('jump', true)
      }

      setTimeout(() => {

        if (!bots[username]) return

        bot.setControlState(randomAction, false)
        bot.setControlState('jump', false)

      }, 1000)

    }, 5000)

  })

  // KICK
  bot.on('kicked', (reason) => {

    console.log(`${username} kicked:`, reason)

    if (bots[username]) {
      bots[username].status = 'kicked'
    }

  })

  // DISCONNECT
  bot.on('end', () => {

    console.log(`${username} disconnected! Reconnecting in 10 sec...`)

    if (bots[username]) {

      bots[username].status = 'reconnecting'

      setTimeout(() => {

        if (bots[username]) {

          createBot(
            bots[username].host,
            bots[username].port,
            username,
            bots[username].password
          )

        }

      }, 10000)

    }

  })

  // ERROR
  bot.on('error', (err) => {

    console.log(`${username} error:`, err.message)

    if (bots[username]) {
      bots[username].status = 'error'
    }

  })

}

// RENDER PORT
app.listen(process.env.PORT || 3000, () => {
  console.log('Multi Bot API Running!')
})