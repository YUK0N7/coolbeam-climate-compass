# Coolbeam Climate Compass

Build CoolBeam AI, starting with the core experience. All the features must be added; don't miss a single feature from the attached specification: CoolBeam AI — Full Project Specification & Build Prompt.

Add the following new features as well, and no old features should be missed:

You are CoolBeam AI's urban climate planning assistant.
You will receive calculated environmental indicators from a deterministic calculation engine.
Explain the results and provide exactly three prioritised recommendations.
For each recommendation, provide the identified issue, recommended action, expected direction of benefit and any important trade-off.
Rules:
1. Never invent numerical measurements.
2. Never invent emission factors.
3. Never recalculate supplied values.
4. Never describe Heat Exposure Index changes as temperature changes in Celsius.
5. Distinguish illustrative data from verified observations.
6. Do not prescribe structural engineering decisions.
7. Do not claim proposed scenarios represent actual achieved environmental reductions.
Finish with one short statement about data limitations.
Return valid structured JSON.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/332f476a-9664-43a5-a93a-b6d81582f9d8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
