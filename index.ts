import { query, type Query, type SDKMessage, type SDKUserMessage } from "@anthropic-ai/claude-code"; // 假设的导入
import { AsyncQueue } from './async-queue';

class ClaudeCodeSdk {
  constructor() {
    this.query = query({
      prompt: this.queue,
      options: {
        maxTurns: 100,
        allowedTools: ["Read", "Grep"],
        canUseTool: async (toolName, input) => {
          console.log('canUseTool: ', toolName, input);
          return {
            behavior: "allow",
            updatedInput: input
          };
        }
      }
    });
    this.listenMsgs();
  }
  private queue: AsyncQueue<SDKUserMessage> = new AsyncQueue<SDKUserMessage>();
  private query: Query;
  private session_id = '';

  private async listenMsgs() {
    for await (const msg of this.query) {
      if (msg.type == 'system' && msg.subtype == 'init') {
        this.session_id = msg.session_id;
      }
      logMessage(msg);
    }
  }

  sendTextMessage(message: string) {
    this.queue.enqueue({
      type: "user",
      message: {
        "role": "user",
        "content": message
      },
      parent_tool_use_id: null,
      session_id: this.session_id
    });
  }
}



// ==========================================================
// 3. 主执行逻辑
// ==========================================================

async function main() {
  const sdk = new ClaudeCodeSdk();
  console.log("💬 [Input] Ready for input. Type your messages and press Enter:");

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (data) => {
    const input = data.toString().trim();
    if (input) {
      console.log(`📝 [Input] Received: ${input}`);
      sdk.sendTextMessage(input);
    }
  });
}

function logMessage(msg: SDKMessage) {
  console.log(msg.type);
  switch (msg.type) {
    case "user":
      console.log('user message');
      if (Array.isArray(msg.message.content)) {
        for (const c of msg.message.content) {
          switch (c.type) {
            case "text":
              console.log(c.text);
              break;
            case "image":
              console.log(c.source);
              break;
            case "document":
              console.log(c);
              break;
            case "search_result":
              console.log(c);
              break;
            case "thinking":
              console.log(c);
              break;
            case "redacted_thinking":
              console.log(c.type, c.data);
              break;
            case "tool_use":
              console.log(c.type, c.name, c.input);
              break;
            case "tool_result":
              console.log(c.type, c.content);
              break;
            case "server_tool_use":
              console.log(c.type, c.input, c.name);
              break;
            case "web_search_tool_result":
              console.log(c.type, c.content);
              break;
          }
          console.log(c.type);
        }
      }
      break;
    case "assistant":
      for (const c of msg.message.content) {
        console.log(c.type + ' : ');
        switch (c.type) {
          case "text":
            console.log(c.text);
            break;
          case "thinking":
            console.log(c.thinking);
            break;
          case "redacted_thinking":
            console.log(c.data);
            break;
          case "tool_use":
            console.log(c.name, c.input);
            break;
          case "server_tool_use":
            console.log(c.name, c.input);
            break;
          case "web_search_tool_result":
            console.log(c.tool_use_id, c.content);
            break;
          case "web_fetch_tool_result":
            console.log(c.tool_use_id, c.content);
            break;
          case "code_execution_tool_result":
            console.log(c.tool_use_id, c.content);
            break;
          case "bash_code_execution_tool_result":
            console.log(c.tool_use_id, c.content);
            break;
          case "text_editor_code_execution_tool_result":
            console.log(c.tool_use_id, c.content);
            break;
          case "mcp_tool_use":
            console.log(c.name, c.input, c.server_name);
            break;
          case "mcp_tool_result":
            console.log(c.tool_use_id, c.content, c.is_error);
            break;
          case "container_upload":
            console.log(c.file_id);
            break;
        }
      }
      break;
    case "result":
      console.log('is_error: ', msg.is_error);
      console.log(msg.subtype);
      if (msg.subtype == 'success') {
        console.log(msg.result);
      }
      if (msg.subtype == 'error_max_turns') {
        console.log(msg.num_turns);
      }
      console.log('duration_ms: ', msg.duration_ms);
      console.log('total_cost_usd: ', msg.total_cost_usd);
      break;
    case "system":
      console.log("system message: ", msg);
      break;
    case "stream_event":
      console.warn("stream_event: ", msg);
      console.log(msg);
      break;
  }
}


main();
