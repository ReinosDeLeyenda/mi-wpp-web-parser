window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_12481", {
  opcode: "OP_12481",
  guessedName: "CMSG_CHAT_MESSAGE_AFK",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Away Message", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    return {
      title: "CMSG_CHAT_MESSAGE_AFK [12481 / 0x30C1] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
