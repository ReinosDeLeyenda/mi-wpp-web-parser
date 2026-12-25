window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "SMSG_CHAT", {
  opcode: "SMSG_CHAT",
  parse(bytes) {
    if (bytes.length < 27) return null;
    const { readU16, readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;

    let off = 0;
    const chatType = bytes[off++];
    const language = readU32(bytes, off); off += 4;
    const targetGuid = readFullGuid(bytes, off); if (!targetGuid) return null; off = targetGuid.offset;
    const constTime = readU32(bytes, off); off += 4;

    const readCString = () => {
      let start = off;
      while (off < bytes.length && bytes[off] !== 0) off++;
      if (off >= bytes.length) return null;
      const str = new TextDecoder("utf-8").decode(bytes.slice(start, off));
      off++;
      return str;
    };

    let channelName = null;
    if (chatType === 17) {
      channelName = readCString();
      if (channelName === null) return null;
    }

    const senderGuid = readFullGuid(bytes, off); if (!senderGuid) return null; off = senderGuid.offset;

    let addonPrefix = null;
    if (language === 0xFFFFFFFF) {
      addonPrefix = readCString();
      if (addonPrefix === null) return null;
    }

    if (off + 4 > bytes.length) return null;
    const textLen = readU32(bytes, off); off += 4;
    if (off + textLen > bytes.length) return null;
    const rawTextBytes = bytes.slice(off, off + textLen);
    const cleanLen = (textLen > 0 && rawTextBytes[textLen - 1] === 0) ? textLen - 1 : textLen;
    const messageText = new TextDecoder("utf-8").decode(rawTextBytes.slice(0, cleanLen));
    off += textLen;

    let chatTag = 0;
    let tagBytes = 0;
    if (off + 2 <= bytes.length) {
      chatTag = readU16(bytes, off);
      off += 2;
      tagBytes = 2;
    } else if (off + 1 <= bytes.length) {
      chatTag = bytes[off++];
      tagBytes = 1;
    }

    const typeNames = {
      1: "Say", 2: "Party", 3: "Raid", 4: "Guild", 5: "Officer",
      6: "Yell", 7: "Whisper", 9: "WhisperInform", 10: "Emote",
      11: "TextEmote", 12: "MonsterSay", 14: "MonsterYell", 17: "Channel", 44: "Battleground", 45: "BattlegroundLeader"
    };

    const fields = [
      ["Chat Type", `${typeNames[chatType] || "Type"} (${chatType})`],
      ["Language", language === 0xFFFFFFFF ? "Addon (0xFFFFFFFF)" : `${language}`],
      ["GUID", targetGuid.formatted],
      ["Sender GUID", senderGuid.formatted]
    ];
    if (channelName !== null) fields.push(["Channel Name", channelName]);
    if (addonPrefix !== null) fields.push(["Addon Prefix", addonPrefix]);
    fields.push(["Text", messageText]);
    fields.push([`Chat Tag (Uint${tagBytes * 8} - ${tagBytes}B)`, `${chatTag}`]);

    if ((chatType === 44 || chatType === 45) && off + 4 <= bytes.length) {
      const bgExtra = readU32(bytes, off);
      const hexBg = Array.from(bytes.slice(off, off + 4)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      off += 4;
      fields.push(["Battleground Footer (Uint32)", `${bgExtra} (0x${bgExtra.toString(16).toUpperCase().padStart(8, "0")} | ${hexBg})`]);
    }

    const rem = bytes.length - off;
    if (rem > 0) {
      const tailHex = Array.from(bytes.slice(off)).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      fields.push([`Trailing Bytes (${rem}B)`, tailHex]);
      off = bytes.length;
    }

    return {
      title: "SMSG_CHAT (V5 / Build 16057)",
      consumed: `${off} / ${bytes.length} bytes`,
      fields
    };
  }
});
