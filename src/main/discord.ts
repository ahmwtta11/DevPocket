const DISCORD_CLIENT_ID = '1581271127454646424'

let client: any = null

export function initDiscordPresence(): void {
  try {
    const DiscordRPC = require('discord-rpc')
    const c = new DiscordRPC.Client({ transport: 'ipc' })
    c.on('ready', () => {
      c.setActivity({
        details: 'DevPocket',
        state: 'Developer toolkit',
        startTimestamp: Date.now(),
        instance: false
      }).catch(() => {})
    })
    c.login({ clientId: DISCORD_CLIENT_ID }).catch(() => {})
    client = c
  } catch {
    // Discord is optional; ignore failures
  }
}

export function disposeDiscordPresence(): void {
  try {
    client?.destroy()
  } catch {
    // Ignore cleanup errors
  }
  client = null
}