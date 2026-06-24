import { env } from "../config/env";

type OpenApiSchema = Record<string, unknown>;

interface OpenApiDocument {
	openapi: string;
	info: {
		title: string;
		description: string;
		version: string;
	};
	servers: Array<{
		url: string;
		description: string;
	}>;
	tags: Array<{
		name: string;
		description: string;
	}>;
	paths: Record<string, unknown>;
	components: {
		schemas: Record<string, OpenApiSchema>;
	};
}

export const openApiDocument: OpenApiDocument = {
	openapi: "3.1.0",
	info: {
		title: "parent communication API",
		description: "OpenAPI documentation for the backend API.",
		version: "1.0.0",
	},
	servers: [
		{
			url: env.BETTER_AUTH_URL,
			description: `${env.NODE_ENV} server`,
		},
	],
	tags: [
		{
			name: "Health",
			description: "Service and dependency health checks.",
		},
		{
			name: "Parent",
			description: "Parent-facing dashboard, schedule, and AI chat features.",
		},
	],
	paths: {
		"/api/parent/chat": {
			post: {
				tags: ["Parent"],
				summary: "Chat with the parent assistant",
				description:
					"Answers parent questions about the linked student using attendance, marks, homework, and teacher remarks.",
				operationId: "postParentChat",
				requestBody: {
					required: true,
					content: {
						"application/json": {
							schema: {
								$ref: "#/components/schemas/ParentChatRequest",
							},
						},
					},
				},
				responses: {
					"200": {
						description: "Assistant response generated.",
						content: {
							"application/json": {
								schema: {
									$ref: "#/components/schemas/ParentChatResponse",
								},
							},
						},
					},
					"400": {
						description: "Invalid request payload.",
						content: {
							"application/json": {
								schema: {
									$ref: "#/components/schemas/ErrorResponse",
								},
							},
						},
					},
					"401": {
						description: "Authentication required.",
						content: {
							"application/json": {
								schema: {
									$ref: "#/components/schemas/ErrorResponse",
								},
							},
						},
					},
				},
			},
		},
		"/api/health": {
			get: {
				tags: ["Health"],
				summary: "Get API health",
				description: "Returns application uptime, environment, and database status.",
				operationId: "getHealth",
				responses: {
					"200": {
						description: "Health check completed.",
						content: {
							"application/json": {
								schema: {
									$ref: "#/components/schemas/HealthResponse",
								},
							},
						},
					},
				},
			},
		},
	},
	components: {
		schemas: {
			HealthResponse: {
				type: "object",
				required: ["success", "status", "timestamp", "environment", "uptime", "services"],
				properties: {
					success: {
						type: "boolean",
						examples: [true],
					},
					status: {
						type: "string",
						enum: ["healthy", "degraded"],
					},
					timestamp: {
						type: "string",
						format: "date-time",
					},
					environment: {
						type: "string",
						enum: ["development", "production", "test"],
					},
					uptime: {
						type: "integer",
						minimum: 0,
					},
					services: {
						type: "object",
						required: ["database"],
						properties: {
							database: {
								type: "string",
								enum: ["healthy", "unhealthy"],
							},
						},
					},
				},
			},
			ErrorResponse: {
				type: "object",
				required: ["success", "message"],
				properties: {
					success: {
						type: "boolean",
						examples: [false],
					},
					message: {
						type: "string",
					},
				},
			},
			ParentChatRequest: {
				type: "object",
				required: ["message"],
				properties: {
					message: {
						type: "string",
						minLength: 1,
						maxLength: 2000,
					},
					conversationId: {
						type: "string",
					},
				},
			},
			ParentChatResponse: {
				type: "object",
				required: ["success", "message", "data"],
				properties: {
					success: {
						type: "boolean",
						examples: [true],
					},
					message: {
						type: "string",
						examples: ["Success"],
					},
					data: {
						type: "object",
						required: ["conversationId", "title", "student", "reply", "messages"],
						properties: {
							conversationId: {
								type: "string",
							},
							title: {
								type: "string",
								nullable: true,
							},
							student: {
								type: "object",
								required: ["id", "name", "classGrade", "sectionName"],
								properties: {
									id: { type: "string" },
									name: { type: "string" },
									classGrade: { type: "string" },
									sectionName: { type: "string" },
								},
							},
							reply: {
								type: "string",
							},
							messages: {
								type: "array",
								items: {
									type: "object",
									required: ["role", "content"],
									properties: {
										role: {
											type: "string",
											enum: ["user", "assistant"],
										},
										content: {
											type: "string",
										},
									},
								},
							},
						},
					},
				},
			},
		},
	},
};
