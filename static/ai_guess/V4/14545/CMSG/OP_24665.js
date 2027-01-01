window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_24665", {
  opcode: "OP_24665",
  guessedName: "CMSG_CHAT_ADDON_MESSAGE_BATTLEGROUND",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Message", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    let sEnd_11 = off; while (sEnd_11 < bytes.length && bytes[sEnd_11] !== 0) sEnd_11++;
    if (sEnd_12 >= bytes.length) return null;
    fields.push(["Prefix", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_13))]); off = sEnd_13 + 1;
    return {
      title: "CMSG_CHAT_ADDON_MESSAGE_BATTLEGROUND [24665 / 0x6059] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
